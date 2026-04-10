import 'package:flutter/material.dart';
import '../services/api_service.dart';
import '../theme.dart';

class CsrMetricsCard extends StatefulWidget {
  const CsrMetricsCard({super.key});
  @override State<CsrMetricsCard> createState() => _CsrMetricsCardState();
}

class _CsrMetricsCardState extends State<CsrMetricsCard> {
  Map<String, dynamic>? _metrics;

  @override
  void initState() {
    super.initState();
    ApiService.getCsrMetrics().then((d) => setState(() => _metrics = d)).catchError((_) {});
  }

  @override
  Widget build(BuildContext context) {
    if (_metrics == null) return const Center(child: CircularProgressIndicator(color: kAccent));
    return Container(
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(color: kSurface, borderRadius: BorderRadius.circular(10), border: Border.all(color: kBorder)),
      child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
        const Text('🌱 CSR Impact', style: TextStyle(color: kAccent, fontWeight: FontWeight.bold, fontSize: 15)),
        const SizedBox(height: 12),
        Row(children: [
          _stat('🥗', '${_metrics!['totalFoodSaved']?.toString() ?? '0'} kg', 'Food Saved'),
          _stat('👥', '${_metrics!['peopleFed']?.toString() ?? '0'}', 'People Fed'),
          _stat('🌍', '${_metrics!['co2Reduced']?.toString() ?? '0'} kg', 'CO₂ Reduced'),
        ]),
      ]),
    );
  }

  Widget _stat(String icon, String value, String label) {
    return Expanded(
      child: Container(
        margin: const EdgeInsets.symmetric(horizontal: 4),
        padding: const EdgeInsets.all(10),
        decoration: BoxDecoration(color: kSurface2, borderRadius: BorderRadius.circular(8)),
        child: Column(children: [
          Text(icon, style: const TextStyle(fontSize: 20)),
          const SizedBox(height: 4),
          Text(value, style: const TextStyle(color: kAccent, fontWeight: FontWeight.bold, fontSize: 16)),
          Text(label, style: const TextStyle(color: kMuted, fontSize: 11)),
        ]),
      ),
    );
  }
}
