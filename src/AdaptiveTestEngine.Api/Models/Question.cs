namespace AdaptiveTestEngine.Api.Models;

public class Question
{
    public int Id { get; set; }
    public string Text { get; set; } = string.Empty;
    public int Difficulty { get; set; }
    public string CorrectAnswer { get; set; } = string.Empty;
    public string Options { get; set; } = string.Empty;
}