using AdaptiveTestEngine.Api.Data;
using AdaptiveTestEngine.Api.Models;
using Microsoft.EntityFrameworkCore;
using DotNetEnv;

Env.Load(Path.Combine(Directory.GetCurrentDirectory(), "..", "..", "..", "..", ".env"));

var builder = WebApplication.CreateBuilder(args);

builder.Services.AddDbContext<AppDbContext>(options =>
    options.UseNpgsql(builder.Configuration.GetConnectionString("DefaultConnection")));

builder.Services.AddHttpClient("EngineClient", client =>
{
    client.BaseAddress = new Uri(builder.Configuration["Engine:BaseUrl"] ?? "http://localhost:8080");
});

builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen();

builder.Services.AddCors();
var app = builder.Build();

using (var scope = app.Services.CreateScope())
{
    var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
    db.Database.EnsureCreated();
}

if (app.Environment.IsDevelopment())
{
    app.UseSwagger();
    app.UseSwaggerUI();
}

app.MapGet("/api/questions", async (AppDbContext db) => 
    await db.Questions.ToListAsync());

app.MapPost("/api/questions", async (Question question, AppDbContext db) =>
{
    db.Questions.Add(question);
    await db.SaveChangesAsync();
    return Results.Created($"/api/questions/{question.Id}", question);
});

app.MapPost("/api/tests/start", async (TestSession session, AppDbContext db) =>
{
    db.TestSessions.Add(session);
    await db.SaveChangesAsync();
    return Results.Created($"/api/tests/{session.Id}", session);
});

app.MapPost("/api/tests/{id}/answer", async (int id, AnswerRequest request, AppDbContext db, IHttpClientFactory clientFactory) =>
{
    var session = await db.TestSessions.FindAsync(id);
    if (session == null) return Results.NotFound();

    var question = await db.Questions.FindAsync(request.QuestionId);
    if (question == null) return Results.NotFound();

    var answeredIds = await db.AnswerRecords
        .Where(a => a.SessionId == id)
        .Select(a => a.QuestionId)
        .ToListAsync();
    answeredIds.Add(request.QuestionId);

    var pool = await db.Questions
        .Where(q => !answeredIds.Contains(q.Id))
        .Select(q => new { q.Id, q.Difficulty })
        .ToListAsync();

    var enginePayload = new
    {
        current_level   = session.CurrentLevel,
        selected_answer = request.SelectedAnswer,
        correct_answer  = question.CorrectAnswer,
        difficulty      = question.Difficulty,
        pool            = pool
    };

    var httpClient = clientFactory.CreateClient("EngineClient");
    var response = await httpClient.PostAsJsonAsync("/next-question", enginePayload);
    if (!response.IsSuccessStatusCode) return Results.Problem("C++ Engine error");

    var result = await response.Content.ReadFromJsonAsync<EngineResponse>();
    if (result == null) return Results.Problem("Engine parse error");

    db.AnswerRecords.Add(new AnswerRecord
    {
        SessionId      = id,
        QuestionId     = request.QuestionId,
        QuestionText   = question.Text,
        SelectedAnswer = request.SelectedAnswer,
        CorrectAnswer  = question.CorrectAnswer,
        IsCorrect      = result.is_correct,
        Difficulty     = question.Difficulty
    });
    session.CurrentLevel = result.new_level;
    await db.SaveChangesAsync();

    return Results.Ok(new
    {
        is_correct     = result.is_correct,
        new_level      = result.new_level,
        question_id    = result.question_id,
        correct_answer = question.CorrectAnswer,
        reason         = result.reason
    });
});

app.MapDelete("/api/questions/{id}", async (int id, AppDbContext db) =>
{
    var q = await db.Questions.FindAsync(id);
    if (q == null) return Results.NotFound();
    db.Questions.Remove(q);
    await db.SaveChangesAsync();
    return Results.NoContent();
});

app.MapGet("/api/tests", async (AppDbContext db) =>
{
    var sessions = await db.TestSessions
        .OrderByDescending(s => s.StartedAt)
        .Select(s => new
        {
            s.Id,
            s.StudentName,
            s.CurrentLevel,
            s.StartedAt,
            s.IsCompleted,
            TotalAnswers = db.AnswerRecords.Count(a => a.SessionId == s.Id),
            CorrectAnswers = db.AnswerRecords.Count(a => a.SessionId == s.Id && a.IsCorrect)
        })
        .ToListAsync();
    return Results.Ok(sessions);
});

app.MapGet("/api/tests/{id}/results", async (int id, AppDbContext db) =>
{
    var session = await db.TestSessions.FindAsync(id);
    if (session == null) return Results.NotFound();

    var answers = await db.AnswerRecords
        .Where(a => a.SessionId == id)
        .Select(a => new
        {
            a.QuestionId,
            a.QuestionText,
            a.SelectedAnswer,
            a.CorrectAnswer,
            a.Difficulty,
            a.IsCorrect
        })
        .ToListAsync();

    var total = answers.Count;
    var correct = answers.Count(a => a.IsCorrect);
    var accuracy = total > 0 ? (correct * 100.0 / total) : 0;

    return Results.Ok(new
    {
        sessionId = session.Id,
        studentName = session.StudentName,
        startedAt = session.StartedAt,
        finalLevel = session.CurrentLevel,
        totalQuestions = total,
        correctAnswers = correct,
        accuracy = Math.Round(accuracy, 1),
        answers
    });
});

app.MapPatch("/api/tests/{id}/complete", async (int id, AppDbContext db) =>
{
    var session = await db.TestSessions.FindAsync(id);
    if (session == null) return Results.NotFound();
    session.IsCompleted = true;
    await db.SaveChangesAsync();
    return Results.Ok(session);
});

app.UseCors(builder => builder.AllowAnyOrigin().AllowAnyMethod().AllowAnyHeader());
app.Run();

record AnswerRequest(int QuestionId, string SelectedAnswer);
record EngineResponse(int question_id, bool is_correct, double new_level, string reason);