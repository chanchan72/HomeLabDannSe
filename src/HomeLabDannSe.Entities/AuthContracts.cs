using System.ComponentModel.DataAnnotations;

namespace HomeLabDannSe.Entities;

public sealed record LoginRequest(
    [Required, StringLength(256)] string Identifier,
    [Required, StringLength(128)] string Password);

public sealed record ForgotPasswordRequest([Required, StringLength(256)] string Identifier);

public sealed record ResetPasswordRequest(
    [Required, StringLength(450)] string UserId,
    [Required, StringLength(2048)] string Token,
    [Required, StringLength(128, MinimumLength = 12)] string Password);

public sealed record ChangePasswordRequest(
    [Required, StringLength(128)] string CurrentPassword,
    [Required, StringLength(128, MinimumLength = 12)] string Password);

public sealed record UserProfile(string Id, string UserName, string DisplayName, bool IsAdministrator,
    bool NeedsPasswordChange);

public sealed record AdminUser(string Id, string DisplayName, string UserName, bool IsActive);
public sealed record UserStatusRequest([Required] bool? IsActive);
public sealed record AuthResponse(string AccessToken, DateTimeOffset ExpiresAt, UserProfile User);
