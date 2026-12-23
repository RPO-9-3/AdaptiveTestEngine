import 'package:http/http.dart' as http;
import 'dart:convert';

const String apiUrl = 'http://localhost:5283';

class ApiService {
  static Future<List<dynamic>> getQuestions() async {
    final res = await http.get(Uri.parse('$apiUrl/api/questions'));
    return jsonDecode(res.body);
  }

  static Future<int> startTest(String name) async {
    final res = await http.post(
      Uri.parse('$apiUrl/api/tests/start'),
      headers: {'Content-Type': 'application/json'},
      body: jsonEncode({'studentName': name}),
    );
    return (jsonDecode(res.body)['id'] as num).toInt();
  }

  static Future<Map<String, dynamic>> submitAnswer(
      int sessionId, int questionId, String selectedAnswer) async {
    final res = await http.post(
      Uri.parse('$apiUrl/api/tests/$sessionId/answer'),
      headers: {'Content-Type': 'application/json'},
      body: jsonEncode({'questionId': questionId, 'selectedAnswer': selectedAnswer}),
    );
    return jsonDecode(res.body);
  }
}