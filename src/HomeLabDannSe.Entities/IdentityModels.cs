using Microsoft.AspNetCore.Identity;

namespace HomeLabDannSe.Entities;

public sealed class AppUser : IdentityUser
{
    public required string DisplayName { get; set; }
    public bool IsActive { get; set; } = true;
    public bool NeedsPasswordChange { get; set; }
}

public sealed class RefreshSession
{
    public Guid Id { get; init; }
    public required string UserId { get; init; }
    public AppUser User { get; init; } = null!;
    public required string SecurityStamp { get; init; }
    public required string TokenHash { get; set; }
    public DateTimeOffset ExpiresAt { get; init; }
}

public static class AppRoles
{
    public const string Administrator = "Administrator";
}
