using System.Data;
using HomeLabDannSe.DataAccess;
using HomeLabDannSe.Entities;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;

namespace HomeLabDannSe.Business;

public sealed record SeedAccount(string UserName, string DisplayName, string? Email = null);
public sealed record SeedOptions(string TemporaryPassword, SeedAccount Backup, SeedAccount FamilyAdmin,
    SeedAccount FamilyMember);

public sealed class DevelopmentSeed(HomeLabDbContext db, UserManager<AppUser> users, RoleManager<IdentityRole> roles)
{
    public async Task RunAsync(SeedOptions options)
    {
        var accounts = new[] { options.Backup, options.FamilyAdmin, options.FamilyMember };
        if (string.IsNullOrWhiteSpace(options.TemporaryPassword) ||
            accounts.Any(account => account is null || string.IsNullOrWhiteSpace(account.UserName) ||
                string.IsNullOrWhiteSpace(account.DisplayName) || account.DisplayName.Length > 100) ||
            accounts.Select(account => account.UserName).Distinct(StringComparer.OrdinalIgnoreCase).Count() != 3)
            throw new InvalidOperationException("Configura las tres cuentas distintas y su contraseña temporal.");

        await using var transaction = await db.Database.BeginTransactionAsync(IsolationLevel.Serializable);
        if (!await roles.RoleExistsAsync(AppRoles.Administrator))
            EnsureSuccess(await roles.CreateAsync(new IdentityRole(AppRoles.Administrator)));

        foreach (var account in accounts)
        {
            var existing = await users.FindByNameAsync(account.UserName);
            if (existing is not null && (!string.IsNullOrWhiteSpace(existing.Email) || string.IsNullOrWhiteSpace(account.Email)))
                continue;

            if (!string.IsNullOrWhiteSpace(account.Email) && await users.FindByEmailAsync(account.Email) is not null)
                throw new InvalidOperationException("Las direcciones de recuperación deben ser únicas.");

            if (existing is not null)
            {
                existing.Email = account.Email;
                existing.EmailConfirmed = true;
                EnsureSuccess(await users.UpdateSecurityStampAsync(existing));
                continue;
            }

            var user = new AppUser
            {
                UserName = account.UserName,
                DisplayName = account.DisplayName,
                Email = account.Email,
                EmailConfirmed = !string.IsNullOrWhiteSpace(account.Email),
                NeedsPasswordChange = true
            };
            EnsureSuccess(await users.CreateAsync(user, options.TemporaryPassword));
            if (account != options.FamilyMember)
                EnsureSuccess(await users.AddToRoleAsync(user, AppRoles.Administrator));
        }

        await transaction.CommitAsync();
    }

    private static void EnsureSuccess(IdentityResult result)
    {
        if (!result.Succeeded)
            throw new InvalidOperationException(string.Join(", ", result.Errors.Select(error => error.Code)));
    }
}
