import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../providers/auth_provider.dart';
import '../services/api_service.dart';
import '../theme.dart';

class RegisterScreen extends StatefulWidget {
  const RegisterScreen({super.key});
  @override State<RegisterScreen> createState() => _RegisterScreenState();
}

class _RegisterScreenState extends State<RegisterScreen> {
  final _nameCtrl     = TextEditingController();
  final _emailCtrl    = TextEditingController();
  final _passwordCtrl = TextEditingController();
  String _role = 'restaurant';
  String _error = '';
  bool _loading = false;

  Future<void> _register() async {
    setState(() { _loading = true; _error = ''; });
    try {
      final res = await ApiService.register(_nameCtrl.text.trim(), _emailCtrl.text.trim(), _passwordCtrl.text, _role);
      if (res['token'] != null) {
        await context.read<AuthProvider>().login(res['token']);
      } else {
        setState(() => _error = res['error'] ?? 'Registration failed');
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
      appBar: AppBar(title: const Text('Create Account')),
      body: SafeArea(
        child: SingleChildScrollView(
          padding: const EdgeInsets.all(24),
          child: Column(
            children: [
              TextField(controller: _nameCtrl, decoration: const InputDecoration(hintText: 'Full Name')),
              const SizedBox(height: 12),
              TextField(controller: _emailCtrl, decoration: const InputDecoration(hintText: 'Email'), keyboardType: TextInputType.emailAddress),
              const SizedBox(height: 12),
              TextField(controller: _passwordCtrl, decoration: const InputDecoration(hintText: 'Password'), obscureText: true),
              const SizedBox(height: 12),
              DropdownButtonFormField<String>(
                value: _role,
                dropdownColor: kSurface2,
                decoration: const InputDecoration(hintText: 'Role'),
                items: const [
                  DropdownMenuItem(value: 'restaurant', child: Text('🍽️ Restaurant')),
                  DropdownMenuItem(value: 'ngo',        child: Text('🤝 NGO')),
                  DropdownMenuItem(value: 'admin',      child: Text('🛡️ Admin')),
                ],
                onChanged: (v) => setState(() => _role = v!),
              ),
              if (_error.isNotEmpty) ...[
                const SizedBox(height: 10),
                Text(_error, style: const TextStyle(color: kDanger, fontSize: 13)),
              ],
              const SizedBox(height: 20),
              _loading
                  ? const CircularProgressIndicator(color: kAccent)
                  : ElevatedButton(onPressed: _register, child: const Text('Create Account')),
              const SizedBox(height: 12),
              TextButton(
                onPressed: () => Navigator.pop(context),
                child: const Text('Already have an account? Login', style: TextStyle(color: kAccent)),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
