using HomeLabDannSe.Entities;
using Microsoft.AspNetCore.Identity.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore;

namespace HomeLabDannSe.DataAccess;

public sealed class HomeLabDbContext(DbContextOptions<HomeLabDbContext> options) : IdentityDbContext<AppUser>(options)
{
    public DbSet<RefreshSession> RefreshSessions => Set<RefreshSession>();

    protected override void OnModelCreating(ModelBuilder builder)
    {
        base.OnModelCreating(builder);
        builder.Entity<AppUser>().Property(user => user.DisplayName).HasMaxLength(100);
        builder.Entity<RefreshSession>(session =>
        {
            session.HasIndex(item => item.TokenHash).IsUnique();
            session.Property(item => item.TokenHash).HasMaxLength(64).IsFixedLength().IsConcurrencyToken();
            session.Property(item => item.SecurityStamp).HasMaxLength(256);
        });
    }
}
