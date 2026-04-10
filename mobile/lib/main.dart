import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import 'providers/auth_provider.dart';
import 'screens/splash_screen.dart';
import 'screens/login_screen.dart';
import 'screens/register_screen.dart';
import 'screens/restaurant_screen.dart';
import 'screens/ngo_screen.dart';
import 'screens/admin_screen.dart';
import 'theme.dart';

void main() {
  runApp(
    ChangeNotifierProvider(
      create: (_) => AuthProvider(),
      child: const SurplusIQApp(),
    ),
  );
}

class SurplusIQApp extends StatelessWidget {
  const SurplusIQApp({super.key});

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: 'Surplus IQ',
      theme: darkTheme,
      debugShowCheckedModeBanner: false,
      initialRoute: '/splash',
      routes: {
        '/splash':   (_) => const SplashScreen(),
        '/home':     (_) => const _RootRouter(),
        '/login':    (_) => const LoginScreen(),
        '/register': (_) => const RegisterScreen(),
      },
    );
  }
}

class _RootRouter extends StatelessWidget {
  const _RootRouter();

  @override
  Widget build(BuildContext context) {
    final auth = context.watch<AuthProvider>();
    if (!auth.isLoggedIn) return const LoginScreen();
    switch (auth.role) {
      case 'restaurant': return const RestaurantScreen();
      case 'ngo':        return const NGOScreen();
      case 'admin':      return const AdminScreen();
      default:           return const LoginScreen();
    }
  }
}
