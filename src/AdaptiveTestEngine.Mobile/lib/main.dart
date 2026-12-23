import 'package:flutter/material.dart';
import 'dart:convert';
import 'dart:math';
import 'services/api.dart';

void main() => runApp(const AdaptiveTestApp());

class AdaptiveTestApp extends StatelessWidget {
  const AdaptiveTestApp({super.key});
  @override
  Widget build(BuildContext context) => MaterialApp(
        title: 'AdaptiveTest',
        debugShowCheckedModeBanner: false,
        theme: ThemeData(
            colorSchemeSeed: Colors.cyan,
            useMaterial3: true,
            brightness: Brightness.dark),
        home: const HomeScreen(),
      );
}

class HomeScreen extends StatefulWidget {
  const HomeScreen({super.key});
  @override
  State<HomeScreen> createState() => _HomeScreenState();
}

class _HomeScreenState extends State<HomeScreen> {
  final nameCtrl = TextEditingController();
  int? sessionId;
  List<dynamic> questions = [];
  List<String>? currentOptions;
  int? currentId;
  int answeredCount = 0;
  double level = 2.5;
  bool loading = false;

  String? selectedAnswer;
  bool? isCorrect;
  String? serverCorrect;
  bool locked = false;

  List<String> parseOptions(dynamic raw) {
    try {
      return (jsonDecode(raw as String) as List)
          .map((e) => e.toString())
          .toList();
    } catch (_) {
      return [];
    }
  }

  // Перемешивает варианты ОДИН раз для текущего вопроса и кэширует
  void shuffleOptionsIfNeeded() {
    if (currentId == null) return;
    if (currentOptions != null) return; // уже перемешаны для этого вопроса

    final q = questions.firstWhere(
      (q) => q['id'] == currentId,
      orElse: () => null,
    );
    if (q == null) return;

    final raw = parseOptions(q['options']);
    raw.shuffle(Random());
    currentOptions = raw;
  }

  dynamic get currentQuestion {
    try {
      return questions.firstWhere((q) => q['id'] == currentId);
    } catch (e) {
      return null;
    }
  }

  Future<void> startTest() async {
    if (nameCtrl.text.trim().isEmpty) return;
    setState(() => loading = true);
    try {
      sessionId = await ApiService.startTest(nameCtrl.text.trim());
      questions = await ApiService.getQuestions();

      if (questions.isEmpty) {
        _toast('Банк вопросов пуст. Добавьте вопросы через панель преподавателя.');
        setState(() {
          sessionId = null;
          loading = false;
        });
        return;
      }

      currentId = questions.first['id'];
      level = 2.5;
      answeredCount = 0;
      currentOptions = null;
      shuffleOptionsIfNeeded();
    } catch (e) {
      _toast('Ошибка: $e');
    }
    setState(() => loading = false);
  }

  Future<void> selectAnswer(String option) async {
    if (locked || sessionId == null) return;
    setState(() {
      selectedAnswer = option;
      locked = true;
    });

    try {
      final data = await ApiService.submitAnswer(
          sessionId!, currentId!, option);
      setState(() {
        isCorrect = data['is_correct'] as bool;
        serverCorrect = data['correct_answer'] as String;
        level = (data['new_level'] as num).toDouble();
      });
      await Future.delayed(const Duration(milliseconds: 900));

      final next = data['question_id'] as int;
      if (answeredCount + 1 >= questions.length || next == -1) {
        setState(() {
          answeredCount++;
          currentId = null;
          currentOptions = null;
        });
      } else {
        setState(() {
          answeredCount++;
          currentId = next;
          selectedAnswer = null;
          isCorrect = null;
          serverCorrect = null;
          locked = false;
          currentOptions = null; // сброс кэша для нового вопроса
        });
        shuffleOptionsIfNeeded(); // перемешать для нового вопроса
      }
    } catch (e) {
      _toast('Ошибка: $e');
      setState(() => locked = false);
    }
  }

  void _toast(String m) =>
      ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(m)));

  Color optionColor(String option) {
    if (selectedAnswer == null) {
      return Theme.of(context).colorScheme.surfaceContainerHighest;
    }
    if (option == serverCorrect) return Colors.green.shade700;
    if (option == selectedAnswer && isCorrect == false) {
      return Colors.red.shade700;
    }
    return Theme.of(context).colorScheme.surfaceContainerHighest;
  }

  @override
  Widget build(BuildContext context) {
    if (sessionId == null) {
      return Scaffold(
        body: Center(
          child: SingleChildScrollView(
            child: Padding(
              padding: const EdgeInsets.all(24),
              child: Column(
                mainAxisAlignment: MainAxisAlignment.center,
                children: [
                  const SizedBox(height: 16),
                  Text(
                    'Вход в тест',
                    style: Theme.of(context).textTheme.headlineMedium?.copyWith(
                          fontWeight: FontWeight.bold,
                          color: Colors.cyan.shade300,
                        ),
                    textAlign: TextAlign.center,
                  ),
                  const SizedBox(height: 40),
                  TextField(
                    controller: nameCtrl,
                    decoration: const InputDecoration(
                      labelText: 'Имя студента',
                      border: OutlineInputBorder(),
                    ),
                    onSubmitted: (_) => startTest(),
                  ),
                  const SizedBox(height: 24),
                  SizedBox(
                    width: double.infinity,
                    height: 50,
                    child: FilledButton(
                      onPressed: loading ? null : startTest,
                      child: loading
                          ? const SizedBox(
                              width: 20,
                              height: 20,
                              child: CircularProgressIndicator(strokeWidth: 2),
                            )
                          : const Text('Начать тест'),
                    ),
                  ),
                ],
              ),
            ),
          ),
        ),
      );
    }

    if (currentId == null) {
      return Scaffold(
        body: Center(
          child: Padding(
            padding: const EdgeInsets.all(24),
            child: Column(
              mainAxisAlignment: MainAxisAlignment.center,
              children: [
                const SizedBox(height: 16),
                Text('Тест завершен',
                    style: Theme.of(context).textTheme.headlineSmall),
                const SizedBox(height: 8),
                Text('Итоговый уровень: ${level.toStringAsFixed(1)}',
                    style: Theme.of(context).textTheme.titleLarge),
                const SizedBox(height: 24),
                FilledButton(
                  onPressed: () {
                    nameCtrl.clear();
                    setState(() {
                      sessionId = null;
                      currentId = null;
                      currentOptions = null;
                      level = 2.5;
                      answeredCount = 0;
                      selectedAnswer = null;
                      isCorrect = null;
                      serverCorrect = null;
                      locked = false;
                    });
                  },
                  child: const Text('Пройти еще раз'),
                ),
              ],
            ),
          ),
        ),
      );
    }

    final q = currentQuestion;
    if (q == null) {
      return Scaffold(
        appBar: AppBar(title: const Text('Ошибка')),
        body: Center(
          child: Column(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              const Icon(Icons.error_outline, size: 60, color: Colors.red),
              const SizedBox(height: 16),
              Text('Вопрос не найден',
                  style: Theme.of(context).textTheme.titleLarge),
              const SizedBox(height: 24),
              FilledButton(
                onPressed: () {
                  setState(() {
                    currentId = null;
                    currentOptions = null;
                  });
                },
                child: const Text('Завершить тест'),
              ),
            ],
          ),
        ),
      );
    }

    // Используем кэш перемешанных вариантов, а не парсим заново
    final options = currentOptions ?? parseOptions(q['options']);

    return Scaffold(
      appBar: AppBar(
        title: Text('Вопрос ${answeredCount + 1}/${questions.length}'),
        actions: [
          Center(
              child: Padding(
            padding: const EdgeInsets.only(right: 16),
            child: Text('Уровень: ${level.toStringAsFixed(1)}'),
          ))
        ],
      ),
      body: Padding(
        padding: const EdgeInsets.all(24),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Container(
              padding: const EdgeInsets.all(16),
              decoration: BoxDecoration(
                  color: Theme.of(context).colorScheme.surfaceContainerHighest,
                  borderRadius: BorderRadius.circular(12)),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(q['text'],
                      style: Theme.of(context).textTheme.titleLarge),
                  const SizedBox(height: 8),
                  Text('Сложность: ${q['difficulty']}',
                      style: Theme.of(context).textTheme.bodyMedium),
                ],
              ),
            ),
            const SizedBox(height: 24),
            Expanded(
              child: ListView.separated(
                itemCount: options.length,
                separatorBuilder: (_, __) => const SizedBox(height: 12),
                itemBuilder: (context, i) {
                  final opt = options[i];
                  return Material(
                    color: optionColor(opt),
                    borderRadius: BorderRadius.circular(10),
                    child: InkWell(
                      borderRadius: BorderRadius.circular(10),
                      onTap: locked ? null : () => selectAnswer(opt),
                      child: Padding(
                        padding: const EdgeInsets.symmetric(
                            horizontal: 16, vertical: 14),
                        child: Row(children: [
                          if (selectedAnswer != null && opt == serverCorrect)
                            const Icon(Icons.check, color: Colors.white),
                          if (selectedAnswer == opt && isCorrect == false)
                            const Icon(Icons.close, color: Colors.white),
                          const SizedBox(width: 8),
                          Expanded(
                              child: Text(opt,
                                  style: const TextStyle(
                                      color: Colors.white, fontSize: 16))),
                        ]),
                      ),
                    ),
                  );
                },
              ),
            ),
          ],
        ),
      ),
    );
  }
}