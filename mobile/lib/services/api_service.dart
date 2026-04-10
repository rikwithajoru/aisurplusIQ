import 'dart:convert';
import 'package:http/http.dart' as http;
import 'package:shared_preferences/shared_preferences.dart';

// Change this to your PC's local IP when testing on a real device
const String baseUrl = 'http://192.168.1.7:3000'; // Your PC's IP on local network

class ApiService {
  static Future<String?> _getToken() async {
    final prefs = await SharedPreferences.getInstance();
    return prefs.getString('token');
  }

  static Future<Map<String, String>> _headers({bool auth = true}) async {
    final headers = {'Content-Type': 'application/json'};
    if (auth) {
      final token = await _getToken();
      if (token != null) headers['Authorization'] = 'Bearer $token';
    }
    return headers;
  }

  // Auth
  static Future<Map<String, dynamic>> register(String name, String email, String password, String role) async {
    final res = await http.post(
      Uri.parse('$baseUrl/api/auth/register'),
      headers: await _headers(auth: false),
      body: jsonEncode({'name': name, 'email': email, 'password': password, 'role': role}),
    );
    return jsonDecode(res.body);
  }

  static Future<Map<String, dynamic>> login(String email, String password) async {
    final res = await http.post(
      Uri.parse('$baseUrl/api/auth/login'),
      headers: await _headers(auth: false),
      body: jsonEncode({'email': email, 'password': password}),
    );
    return jsonDecode(res.body);
  }

  // Food
  static Future<List<dynamic>> getFoodListings() async {
    final res = await http.get(Uri.parse('$baseUrl/api/food'), headers: await _headers());
    return jsonDecode(res.body);
  }

  static Future<Map<String, dynamic>> postFoodListing(Map<String, dynamic> data) async {
    final res = await http.post(
      Uri.parse('$baseUrl/api/food'),
      headers: await _headers(),
      body: jsonEncode(data),
    );
    return jsonDecode(res.body);
  }

  static Future<Map<String, dynamic>> predictSurplus(int dayOfWeek, double prevQty, double demand) async {
    final res = await http.post(
      Uri.parse('$baseUrl/api/food/predict'),
      headers: await _headers(),
      body: jsonEncode({'day_of_week': dayOfWeek, 'previous_quantity': prevQty, 'demand': demand}),
    );
    return jsonDecode(res.body);
  }

  // Claims
  static Future<Map<String, dynamic>> claimFood(String foodListingId) async {
    final res = await http.post(
      Uri.parse('$baseUrl/api/claims'),
      headers: await _headers(),
      body: jsonEncode({'foodListingId': foodListingId}),
    );
    return jsonDecode(res.body);
  }

  static Future<List<dynamic>> getMyClaims() async {
    final res = await http.get(Uri.parse('$baseUrl/api/claims/my'), headers: await _headers());
    return jsonDecode(res.body);
  }

  // CSR
  static Future<Map<String, dynamic>> getCsrMetrics() async {
    final res = await http.get(Uri.parse('$baseUrl/api/csr/metrics'), headers: await _headers());
    return jsonDecode(res.body);
  }
}
