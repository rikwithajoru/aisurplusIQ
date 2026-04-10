import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../providers/auth_provider.dart';
import '../services/api_service.dart';
import '../theme.dart';
import '../widgets/food_listings_list.dart';
import '../widgets/csr_metrics_card.dart';

class AdminScreen extends StatefulWidget {
  const AdminScreen({super.key});
  @override State<AdminScreen> createState() => _AdminScreenState();
}

class _AdminScreenState extends State<AdminScreen> {
  List<dynamic> _listings = [];

  @override
  void initState() {
    super.initState();
    ApiService.getFoodListings().then((d) => setState(() => _listings = d)).catchError((_) {});
  }

  @override
  Widget build(BuildContext context) {
    final auth = context.read<AuthProvider>();
    return Scaffold(
      appBar: AppBar(
        title: const Text('🌿 Surplus IQ — Admin'),
        actions: [
          TextButton(onPressed: auth.logout, child: const Text('Logout', style: TextStyle(color: kMuted))),
        ],
      ),
      body: SingleChildScrollView(
        padding: const EdgeInsets.all(16),
        child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
          const CsrMetricsCard(),
          const SizedBox(height: 20),
          const Text('All Food Listings', style: TextStyle(color: kText, fontWeight: FontWeight.bold, fontSize: 15)),
          const SizedBox(height: 10),
          FoodListingsList(listings: _listings),
        ]),
      ),
    );
  }
}
