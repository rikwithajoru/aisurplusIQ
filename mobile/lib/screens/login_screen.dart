import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../providers/auth_provider.dart';
import '../services/api_service.dart';
import '../theme.dart';

class LoginScreen extends StatefulWidget {
  const LoginScreen({super.key});
  @override State<LoginScreen> createState() => _LoginScreenState();
}

class _LoginScreenState extends State<LoginScreen> {
  final _emailCtrl    = TextEditingController();
  final _passwordCtrl = TextEditingController();
  String _error = '';
  bool _loading = false;

  Future<void> _login() async {
    setState(() { _loading = true; _error = ''; });
    try {
      final res = await ApiService.login(_emailCtrl.text.trim(), _passwordCtrl.text);
      if (res['token'] != null) {
        await context.read<AuthProvider>().login(res['token']);
      } else {
        setState(() => _error = res['error'] ?? 'Login failed');
      }
    } catch (_) {
      setState(() => _error = 'Connection error — is the server running?');
    } finally {
      setState(() => _loading = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: SafeArea(
        child: Center(
          child: SingleChildScrollView(
            padding: const EdgeInsets.all(24),
            child: Column(
              children: [
                const Text('🌿 Surplus IQ', style: TextStyle(fontSize: 28, fontWeight: FontWeight.bold, color: kAccent)),
                const SizedBox(height: 8),
                const Text('Sign in to your account', style: TextStyle(color: kMuted)),
                const SizedBox(height: 32),
                TextField(controller: _emailCtrl, decoration: const InputDecoration(hintText: 'Email'), keyboardType: TextInputType.emailAddress),
                const SizedBox(height: 12),
                TextField(controller: _passwordCtrl, decoration: const InputDecoration(hintText: 'Password'), obscureText: true),
                if (_error.isNotEmpty) ...[
                  const SizedBox(height: 10),
                  Text(_error, style: const TextStyle(color: kDanger, fontSize: 13)),
                ],
                const SizedBox(height: 20),
                _loading
                    ? const CircularProgressIndicator(color: kAccent)
                    : ElevatedButton(onPressed: _login, child: const Text('Login')),
                const SizedBox(height: 16),
                TextButton(
                  onPressed: () => Navigator.pushNamed(context, '/register'),
                  child: const Text('No account? Register', style: TextStyle(color: kAccent)),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}
