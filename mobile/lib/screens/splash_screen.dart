import 'package:flutter/material.dart';
import '../theme.dart';

class SplashScreen extends StatefulWidget {
  const SplashScreen({super.key});
  @override State<SplashScreen> createState() => _SplashScreenState();
}

class _SplashScreenState extends State<SplashScreen> with TickerProviderStateMixin {
  late AnimationController _scaleCtrl;
  late AnimationController _fadeCtrl;
  late Animation<double> _scale;
  late Animation<double> _fade;
  late Animation<double> _textFade;

  @override
  void initState() {
    super.initState();

    _scaleCtrl = AnimationController(vsync: this, duration: const Duration(milliseconds: 900));
    _fadeCtrl  = AnimationController(vsync: this, duration: const Duration(milliseconds: 600));

    _scale = CurvedAnimation(parent: _scaleCtrl, curve: Curves.elasticOut);
    _fade  = CurvedAnimation(parent: _scaleCtrl, curve: Curves.easeIn);
    _textFade = CurvedAnimation(parent: _fadeCtrl, curve: Curves.easeIn);

    _scaleCtrl.forward().then((_) => _fadeCtrl.forward());

    // Navigate after 2.5s
    Future.delayed(const Duration(milliseconds: 2500), () {
      if (mounted) Navigator.pushReplacementNamed(context, '/home');
    });
  }

  @override
  void dispose() {
    _scaleCtrl.dispose();
    _fadeCtrl.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: kBg,
      body: Center(
        child: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            ScaleTransition(
              scale: _scale,
              child: FadeTransition(
                opacity: _fade,
                child: CustomPaint(
                  size: const Size(120, 120),
                  painter: _SurplusIQIconPainter(),
                ),
              ),
            ),
            const SizedBox(height: 28),
            FadeTransition(
              opacity: _textFade,
              child: Column(children: [
                const Text(
                  'Surplus IQ',
                  style: TextStyle(
                    color: kAccent,
                    fontSize: 32,
                    fontWeight: FontWeight.bold,
                    letterSpacing: 1.5,
                  ),
                ),
                const SizedBox(height: 8),
                Text(
                  'Smart Food. Zero Waste.',
                  style: TextStyle(
                    color: kMuted,
                    fontSize: 14,
                    letterSpacing: 0.5,
                  ),
                ),
              ]),
            ),
            const SizedBox(height: 60),
            FadeTransition(
              opacity: _textFade,
              child: SizedBox(
                width: 40,
                height: 40,
                child: CircularProgressIndicator(
                  strokeWidth: 2,
                  color: kAccent.withOpacity(0.5),
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }
}

class _SurplusIQIconPainter extends CustomPainter {
  @override
  void paint(Canvas canvas, Size size) {
    final cx = size.width / 2;
    final cy = size.height / 2;

    // Background circle
    final bgPaint = Paint()..color = const Color(0xFF1A1D27);
    canvas.drawCircle(Offset(cx, cy), size.width / 2, bgPaint);

    // Outer ring
    final ringPaint = Paint()
      ..color = kAccent.withOpacity(0.3)
      ..style = PaintingStyle.stroke
      ..strokeWidth = 2;
    canvas.drawCircle(Offset(cx, cy), size.width / 2 - 2, ringPaint);

    // Bowl shape (bottom half ellipse)
    final bowlPaint = Paint()
      ..color = kAccent
      ..style = PaintingStyle.stroke
      ..strokeWidth = 3.5
      ..strokeCap = StrokeCap.round;

    final bowlRect = Rect.fromCenter(center: Offset(cx, cy + 10), width: 64, height: 36);
    canvas.drawArc(bowlRect, 0, 3.14159, false, bowlPaint);

    // Bowl base line
    canvas.drawLine(Offset(cx - 32, cy + 10), Offset(cx + 32, cy + 10), bowlPaint);

    // Steam lines above bowl
    final steamPaint = Paint()
      ..color = kAccent.withOpacity(0.7)
      ..style = PaintingStyle.stroke
      ..strokeWidth = 2.5
      ..strokeCap = StrokeCap.round;

    final path1 = Path();
    path1.moveTo(cx - 14, cy - 4);
    path1.quadraticBezierTo(cx - 18, cy - 14, cx - 14, cy - 22);
    canvas.drawPath(path1, steamPaint);

    final path2 = Path();
    path2.moveTo(cx, cy - 4);
    path2.quadraticBezierTo(cx - 4, cy - 14, cx, cy - 22);
    canvas.drawPath(path2, steamPaint);

    final path3 = Path();
    path3.moveTo(cx + 14, cy - 4);
    path3.quadraticBezierTo(cx + 18, cy - 14, cx + 14, cy - 22);
    canvas.drawPath(path3, steamPaint);

    // Leaf on top right
    final leafPaint = Paint()
      ..color = kAccent
      ..style = PaintingStyle.fill;

    final leafPath = Path();
    leafPath.moveTo(cx + 26, cy - 28);
    leafPath.quadraticBezierTo(cx + 38, cy - 42, cx + 44, cy - 30);
    leafPath.quadraticBezierTo(cx + 32, cy - 24, cx + 26, cy - 28);
    canvas.drawPath(leafPath, leafPaint);

    // Leaf vein
    final veinPaint = Paint()
      ..color = kBg
      ..style = PaintingStyle.stroke
      ..strokeWidth = 1.2
      ..strokeCap = StrokeCap.round;
    canvas.drawLine(Offset(cx + 26, cy - 28), Offset(cx + 40, cy - 34), veinPaint);
  }

  @override
  bool shouldRepaint(_) => false;
}
