using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using HomeLabDannSe.Entities;
using Microsoft.IdentityModel.Tokens;

namespace HomeLabDannSe.API;

public sealed class JwtIssuer
{
    private readonly SymmetricSecurityKey key;
    private readonly string issuer;
    private readonly string audience;

    public JwtIssuer(IConfiguration configuration)
    {
        var secret = configuration["Auth:SigningKey"]
            ?? throw new InvalidOperationException("Configura Auth:SigningKey con 32 bytes aleatorios en Base64.");
        var bytes = Convert.FromBase64String(secret);
        if (bytes.Length < 32)
            throw new InvalidOperationException("Auth:SigningKey debe contener al menos 32 bytes.");
        key = new SymmetricSecurityKey(bytes);
        issuer = configuration["Auth:Issuer"] ?? "HomeLabDannSe";
        audience = configuration["Auth:Audience"] ?? "HomeLabDannSe.Client";
    }

    public AuthResponse Issue(Guid sessionId, UserProfile profile, DateTimeOffset now)
    {
        var expires = now.AddMinutes(10);
        var token = new JwtSecurityToken(issuer, audience,
            [new Claim(JwtRegisteredClaimNames.Sub, profile.Id), new Claim("sid", sessionId.ToString())],
            now.UtcDateTime, expires.UtcDateTime, new SigningCredentials(key, SecurityAlgorithms.HmacSha256));
        return new AuthResponse(new JwtSecurityTokenHandler().WriteToken(token), expires, profile);
    }

    public TokenValidationParameters ValidationParameters() => new()
    {
        ValidateIssuer = true,
        ValidIssuer = issuer,
        ValidateAudience = true,
        ValidAudience = audience,
        ValidateIssuerSigningKey = true,
        IssuerSigningKey = key,
        ValidAlgorithms = [SecurityAlgorithms.HmacSha256],
        ValidateLifetime = true,
        ClockSkew = TimeSpan.FromSeconds(15)
    };
}
