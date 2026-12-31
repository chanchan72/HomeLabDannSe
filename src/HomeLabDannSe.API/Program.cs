using System.IdentityModel.Tokens.Jwt;
using System.Threading.RateLimiting;
using HomeLabDannSe.API;
using HomeLabDannSe.Business;
using HomeLabDannSe.DataAccess;
using HomeLabDannSe.Entities;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.DataProtection;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.RateLimiting;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;

var builder = WebApplication.CreateBuilder(args);
var development = builder.Environment.IsDevelopment();
var seedRequested = args.Contains("--seed-development", StringComparer.Ordinal);
var connectionString = builder.Configuration.GetConnectionString("DefaultConnection")
    ?? throw new InvalidOperationException("Configura ConnectionStrings:DefaultConnection.");
var jwt = new JwtIssuer(builder.Configuration);
builder.Services.AddSingleton(jwt);
builder.Services.AddSingleton(TimeProvider.System);
builder.Services.AddMemoryCache();
builder.Services.AddSingleton(new DriveConfiguration(builder.Configuration, builder.Environment));
builder.Services.AddSingleton<DriveConnections>();
builder.Services.AddHttpClient<DriveClient>(client => client.Timeout = TimeSpan.FromSeconds(12))
    .RemoveAllLoggers()
    .ConfigurePrimaryHttpMessageHandler(() => new HttpClientHandler { AllowAutoRedirect = false, UseCookies = false });
builder.Services.AddDbContext<HomeLabDbContext>(options => options.UseSqlServer(connectionString));
builder.Services.AddIdentityCore<AppUser>(options =>
    {
        options.Password.RequiredLength = 12;
        options.User.RequireUniqueEmail = false; // Recovery is optional until an address is provided.
        options.Lockout.MaxFailedAccessAttempts = 5;
        options.Lockout.DefaultLockoutTimeSpan = TimeSpan.FromMinutes(10);
    })
    .AddRoles<IdentityRole>()
    .AddSignInManager()
    .AddEntityFrameworkStores<HomeLabDbContext>()
    .AddDefaultTokenProviders();
builder.Services.Configure<DataProtectionTokenProviderOptions>(options =>
    options.TokenLifespan = TimeSpan.FromMinutes(30));
var protection = builder.Services.AddDataProtection().SetApplicationName("HomeLabDannSe");
var keyDirectory = builder.Configuration["DataProtection:KeyDirectory"];
if (!string.IsNullOrWhiteSpace(keyDirectory))
    protection.PersistKeysToFileSystem(new DirectoryInfo(keyDirectory));
builder.Services.AddScoped<SessionService>();
builder.Services.AddScoped<AccountService>();
builder.Services.AddScoped<DevelopmentSeed>();
builder.Services.AddSingleton<RecoveryMail>();
builder.Services.AddAuthentication(JwtBearerDefaults.AuthenticationScheme).AddJwtBearer(options =>
{
    options.MapInboundClaims = false;
    options.TokenValidationParameters = jwt.ValidationParameters();
    options.Events = new JwtBearerEvents
    {
        OnTokenValidated = async context =>
        {
            var subject = context.Principal?.FindFirst(JwtRegisteredClaimNames.Sub)?.Value;
            var session = context.Principal?.FindFirst("sid")?.Value;
            if (subject is null || !Guid.TryParse(session, out var sessionId))
            {
                context.Fail("Invalid session.");
                return;
            }

            var services = context.HttpContext.RequestServices;
            var user = await services.GetRequiredService<SessionService>()
                .ValidateAsync(sessionId, subject, development, context.HttpContext.RequestAborted);
            if (user is null)
            {
                context.Fail("Invalid session.");
                return;
            }

            context.HttpContext.Items[typeof(AppUser)] = user;
            var users = services.GetRequiredService<UserManager<AppUser>>();
            if (await users.IsInRoleAsync(user, AppRoles.Administrator)
                && context.Principal!.Identity is System.Security.Claims.ClaimsIdentity identity)
                identity.AddClaim(new System.Security.Claims.Claim(System.Security.Claims.ClaimTypes.Role, AppRoles.Administrator));
        }
    };
});
builder.Services.AddAuthorization();
builder.Services.AddRateLimiter(options =>
{
    options.RejectionStatusCode = StatusCodes.Status429TooManyRequests;
    options.AddPolicy("credentials", http => RateLimitPartition.GetFixedWindowLimiter(
        http.Connection.RemoteIpAddress?.ToString() ?? "unknown",
        _ => new FixedWindowRateLimiterOptions { PermitLimit = 25, Window = TimeSpan.FromMinutes(1) }));
    options.AddPolicy("drive", http => RateLimitPartition.GetFixedWindowLimiter(
        http.User.FindFirst("sid")?.Value ?? http.Connection.RemoteIpAddress?.ToString() ?? "unknown",
        _ => new FixedWindowRateLimiterOptions { PermitLimit = 60, Window = TimeSpan.FromMinutes(1) }));
});
builder.Services.AddControllers();
builder.Services.AddProblemDetails();
builder.Services.AddOpenApi();

var app = builder.Build();
if (seedRequested)
{
    if (!development)
        throw new InvalidOperationException("Las cuentas temporales solo se crean en Development.");

    await using var scope = app.Services.CreateAsyncScope();
    var seed = app.Configuration.GetSection("Seed").Get<SeedOptions>()
        ?? throw new InvalidOperationException("Configura Seed mediante secretos locales.");
    await scope.ServiceProvider.GetRequiredService<DevelopmentSeed>().RunAsync(seed);
    return;
}

app.UseExceptionHandler();
if (development)
    app.MapOpenApi();
else
{
    app.UseHsts();
    app.UseHttpsRedirection();
}
app.Use(async (context, next) =>
{
    if (context.Request.Path.StartsWithSegments("/api"))
    {
        context.Response.Headers.CacheControl = "no-store";
        context.Response.Headers.XContentTypeOptions = "nosniff";
    }

    await next(context);
});
app.UseAuthentication();
app.UseRateLimiter();
app.UseAuthorization();
app.MapControllers();
app.Run();
