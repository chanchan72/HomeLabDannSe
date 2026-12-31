using HomeLabDannSe.Business;
using HomeLabDannSe.Entities;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;

namespace HomeLabDannSe.API;

[ApiController]
[Route("api/auth")]
public sealed class AuthController : ControllerBase
{
    private const string CookieName = "__Secure-homelab-session";
    private readonly SessionService sessions;
    private readonly AccountService accounts;
    private readonly RecoveryMail recovery;
    private readonly IWebHostEnvironment environment;
    private readonly TimeProvider clock;
    private readonly JwtIssuer issuer;

    public AuthController(SessionService sessions, AccountService accounts, RecoveryMail recovery,
        IWebHostEnvironment environment, TimeProvider clock, JwtIssuer issuer)
    {
        this.sessions = sessions;
        this.accounts = accounts;
        this.recovery = recovery;
        this.environment = environment;
        this.clock = clock;
        this.issuer = issuer;
    }

    [HttpPost("login"), EnableRateLimiting("credentials")]
    public async Task<ActionResult<AuthResponse>> Login(LoginRequest request, CancellationToken ct)
    {
        if (!HasClientHeader())
            return BadRequest();
        var session = await sessions.LoginAsync(request, environment.IsDevelopment(), ct);
        if (session is null)
            return Problem("El usuario o la contraseña no son válidos, o la cuenta no está disponible.", statusCode: 401);

        return await StartSessionAsync(session);
    }

    [HttpPost("refresh"), EnableRateLimiting("credentials")]
    public async Task<ActionResult<AuthResponse>> Refresh(CancellationToken ct)
    {
        if (!HasClientHeader())
            return BadRequest();
        if (!Request.Cookies.TryGetValue(CookieName, out var token))
            return Unauthorized();

        var session = await sessions.RefreshAsync(token, environment.IsDevelopment(), ct);
        return session is null ? Unauthorized() : await StartSessionAsync(session);
    }

    [HttpPost("logout")]
    public async Task<IActionResult> Logout(CancellationToken ct)
    {
        if (!HasClientHeader())
            return BadRequest();
        if (Request.Cookies.TryGetValue(CookieName, out var token))
            await sessions.LogoutAsync(token, ct);

        Response.Cookies.Delete(CookieName, CookieSettings());
        return NoContent();
    }

    [HttpGet("me"), Authorize]
    public Task<UserProfile> Me() => sessions.ProfileAsync(CurrentUser);

    [HttpPost("change-password"), Authorize, EnableRateLimiting("credentials")]
    public async Task<IActionResult> ChangePassword(ChangePasswordRequest request)
    {
        var result = await accounts.ChangePasswordAsync(CurrentUser.Id, request);
        if (!result.Succeeded)
            return PasswordProblem(result);
        Response.Cookies.Delete(CookieName, CookieSettings());
        return NoContent();
    }

    [HttpPost("forgot-password"), EnableRateLimiting("credentials")]
    public async Task<IActionResult> ForgotPassword(ForgotPasswordRequest request, CancellationToken ct)
    {
        if (!HasClientHeader())
            return BadRequest();
        if (await accounts.PrepareRecoveryAsync(request.Identifier) is { } delivery)
            await recovery.DeliverAsync(delivery.Email, delivery.Id, delivery.Token, ct);
        return Accepted();
    }

    [HttpPost("reset-password"), EnableRateLimiting("credentials")]
    public async Task<IActionResult> ResetPassword(ResetPasswordRequest request)
    {
        if (!HasClientHeader())
            return BadRequest();
        var result = await accounts.ResetPasswordAsync(request);
        if (!result.Succeeded)
            return PasswordProblem(result);
        Response.Cookies.Delete(CookieName, CookieSettings());
        return NoContent();
    }

    private AppUser CurrentUser => (AppUser)HttpContext.Items[typeof(AppUser)]!;
    private bool HasClientHeader() => Request.Headers["X-HomeLab-Client"] == "web";

    private async Task<AuthResponse> StartSessionAsync(ActiveSession active)
    {
        var cookie = CookieSettings();
        cookie.Expires = active.Session.ExpiresAt;
        Response.Cookies.Append(CookieName, active.RefreshToken, cookie);
        return issuer.Issue(active.Session.Id, await sessions.ProfileAsync(active.Session.User), clock.GetUtcNow());
    }

    private static CookieOptions CookieSettings() => new()
    {
        HttpOnly = true,
        Secure = true,
        SameSite = SameSiteMode.Strict,
        Path = "/api/auth"
    };

    private ObjectResult PasswordProblem(IdentityResult result)
    {
        if (result.Errors.Any(error => error.Code == "SamePassword"))
            return Problem("Elige una contraseña distinta de la actual.", statusCode: 400);

        var detail = result.Errors.Any(error => error.Code.StartsWith("Password", StringComparison.Ordinal)
            && error.Code != "PasswordMismatch")
            ? "Usa al menos 12 caracteres, con mayúsculas, minúsculas, números y símbolos."
            : "Comprueba tu contraseña actual o solicita un nuevo enlace de recuperación.";
        return Problem(detail, statusCode: 400);
    }
}
