using System.Data;
using HomeLabDannSe.DataAccess;
using HomeLabDannSe.Entities;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;

namespace HomeLabDannSe.Business;

public sealed class AccountService(UserManager<AppUser> users, IPasswordHasher<AppUser> passwordHasher, HomeLabDbContext db)
{
    public async Task<IdentityResult> ChangePasswordAsync(string userId, ChangePasswordRequest request)
    {
        var user = await users.FindByIdAsync(userId);
        if (user is null || !user.IsActive)
            return IdentityResult.Failed(new IdentityError { Code = "AccountUnavailable" });
        if (request.CurrentPassword == request.Password)
            return IdentityResult.Failed(new IdentityError { Code = "SamePassword" });

        user.NeedsPasswordChange = false;
        return await users.ChangePasswordAsync(user, request.CurrentPassword, request.Password);
    }

    public async Task<IdentityResult> ResetPasswordAsync(ResetPasswordRequest request)
    {
        var user = await users.FindByIdAsync(request.UserId);
        if (user is null || !user.IsActive || !user.EmailConfirmed)
            return IdentityResult.Failed(new IdentityError { Code = "InvalidToken" });
        if (user.PasswordHash is { } hash && passwordHasher.VerifyHashedPassword(user, hash, request.Password)
            != PasswordVerificationResult.Failed)
            return IdentityResult.Failed(new IdentityError { Code = "InvalidToken" });

        user.NeedsPasswordChange = false;
        return await users.ResetPasswordAsync(user, request.Token, request.Password);
    }

    public async Task<(string Email, string Id, string Token)?> PrepareRecoveryAsync(string identifier)
    {
        identifier = identifier.Trim();
        var user = await users.FindByNameAsync(identifier) ?? await users.FindByEmailAsync(identifier);
        if (user is null || !user.IsActive || !user.EmailConfirmed || string.IsNullOrWhiteSpace(user.Email))
            return null;

        return (user.Email, user.Id, await users.GeneratePasswordResetTokenAsync(user));
    }

    public Task<List<AdminUser>> ListUsersAsync(CancellationToken ct) =>
        users.Users.OrderBy(user => user.DisplayName)
            .Select(user => new AdminUser(user.Id, user.DisplayName, user.UserName!, user.IsActive))
            .ToListAsync(ct);

    public async Task<bool> SetActiveAsync(string actorId, string targetId, bool isActive, CancellationToken ct)
    {
        if (actorId == targetId)
            return false;

        await using var transaction = await db.Database.BeginTransactionAsync(IsolationLevel.Serializable, ct);
        var actor = await users.FindByIdAsync(actorId);
        var target = await users.FindByIdAsync(targetId);
        if (target is null || actor is null || !actor.IsActive || !await users.IsInRoleAsync(actor, AppRoles.Administrator))
            return false;

        if (target.IsActive != isActive)
        {
            target.IsActive = isActive;
            if (!(await users.UpdateSecurityStampAsync(target)).Succeeded)
                return false;
        }

        await transaction.CommitAsync(ct);
        return true;
    }
}
