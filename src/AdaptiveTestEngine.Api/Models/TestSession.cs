namespace AdaptiveTestEngine.Api.Models;

public class TestSession
{
    public int Id { get; set; }
    public string StudentName { get; set; } = string.Empty;
    public double CurrentLevel { get; set; } = 2.5;
    public DateTime StartedAt { get; set; } = DateTime.UtcNow;
    public bool IsCompleted { get; set; }
}