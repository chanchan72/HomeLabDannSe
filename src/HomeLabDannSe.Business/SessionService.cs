using System.Security.Cryptography;
using System.Text;
using HomeLabDannSe.DataAccess;
using HomeLabDannSe.Entities;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;

namespace HomeLabDannSe.Business;

public sealed record ActiveSession(RefreshSession Session, string RefreshToken);

public sealed class SessionService(HomeLabDbContext db, UserManager<AppUser> users,
    SignInManager<AppUser> signIn, TimeProvider clock)
{
    public async Task<ActiveSession?> LoginAsync(LoginRequest request, bool allowTemporary, CancellationToken ct)
    {
        var identifier = request.Identifier.Trim();
        var user = await users.FindByNameAsync(identifier) ?? await users.FindByEmailAsync(identifier);
        if (user is null || !user.IsActive || (user.NeedsPasswordChange && !allowTemporary))
            return null;

        if (!(await signIn.CheckPasswordSignInAsync(user, request.Password, lockoutOnFailure: true)).Succeeded)
            return null;

        await db.RefreshSessions.Where(item => item.UserId == user.Id && item.ExpiresAt <= clock.GetUtcNow())
            .ExecuteDeleteAsync(ct);
        var token = CreateToken();
        var session = new RefreshSession
        {
            Id = Guid.NewGuid(),
            UserId = user.Id,
            User = user,
            SecurityStamp = await users.GetSecurityStampAsync(user),
            TokenHash = Hash(token),
            ExpiresAt = clock.GetUtcNow().AddDays(7)
        };
        db.RefreshSessions.Add(session);
        await db.SaveChangesAsync(ct);
        return new ActiveSession(session, token);
    }

    public async Task<ActiveSession?> RefreshAsync(string token, bool allowTemporary, CancellationToken ct)
    {
        var hash = Hash(token);
        var session = await ValidSessions(allowTemporary).Include(item => item.User)
            .SingleOrDefaultAsync(item => item.TokenHash == hash, ct);
        if (session is null)
            return null;

        var replacement = CreateToken();
        session.TokenHash = Hash(replacement);
        try
        {
            await db.SaveChangesAsync(ct);
            return new ActiveSession(session, replacement);
        }
        catch (DbUpdateConcurrencyException)
        {
            return null;
        }
    }

    public Task<AppUser?> ValidateAsync(Guid sessionId, string userId, bool allowTemporary, CancellationToken ct) =>
        ValidSessions(allowTemporary).AsNoTracking()
            .Where(item => item.Id == sessionId && item.UserId == userId)
            .Select(item => item.User).SingleOrDefaultAsync(ct);

    public Task LogoutAsync(string token, CancellationToken ct)
    {
        var hash = Hash(token);
        return db.RefreshSessions.Where(session => session.TokenHash == hash).ExecuteDeleteAsync(ct);
    }

    public async Task<UserProfile> ProfileAsync(AppUser user) =>
        new(user.Id, user.UserName!, user.DisplayName, await users.IsInRoleAsync(user, AppRoles.Administrator),
            user.NeedsPasswordChange);

    private IQueryable<RefreshSession> ValidSessions(bool allowTemporary)
    {
        var now = clock.GetUtcNow();
        return db.RefreshSessions.Where(item => item.ExpiresAt > now && item.User.IsActive
            && item.SecurityStamp == item.User.SecurityStamp && (allowTemporary || !item.User.NeedsPasswordChange));
    }

    private static string CreateToken() => Convert.ToHexString(RandomNumberGenerator.GetBytes(32));
    private static string Hash(string token) => Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(token)));
}
