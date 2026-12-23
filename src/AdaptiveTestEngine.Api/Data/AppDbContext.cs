using AdaptiveTestEngine.Api.Models;
using Microsoft.EntityFrameworkCore;

namespace AdaptiveTestEngine.Api.Data;

public class AppDbContext : DbContext
{
    public AppDbContext(DbContextOptions<AppDbContext> options) : base(options) { }

    public DbSet<Question> Questions => Set<Question>();
    public DbSet<TestSession> TestSessions => Set<TestSession>();
    public DbSet<AnswerRecord> AnswerRecords => Set<AnswerRecord>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        
    }
}