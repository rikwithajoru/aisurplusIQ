import 'package:flutter/material.dart';
import 'package:flutter_map/flutter_map.dart';
import 'package:latlong2/latlong.dart';
import 'package:provider/provider.dart';
import '../providers/auth_provider.dart';
import '../services/api_service.dart';
import '../theme.dart';
import '../widgets/food_listings_list.dart';

class NGOScreen extends StatefulWidget {
  const NGOScreen({super.key});
  @override State<NGOScreen> createState() => _NGOScreenState();
}

class _NGOScreenState extends State<NGOScreen> with SingleTickerProviderStateMixin {
  late TabController _tabs;
  List<dynamic> _listings = [];
  List<dynamic> _claims   = [];
  String _error = '';

  @override
  void initState() {
    super.initState();
    _tabs = TabController(length: 2, vsync: this);
    _load();
  }

  Future<void> _load() async {
    try {
      final l = await ApiService.getFoodListings();
      final c = await ApiService.getMyClaims();
      setState(() { _listings = l; _claims = c; });
    } catch (_) {
      setState(() => _error = 'Failed to load data');
    }
  }

  Future<void> _claim(String id) async {
    try {
      final res = await ApiService.claimFood(id);
      if (res['_id'] != null) {
        setState(() {
          _listings = _listings.map((l) => l['_id'] == id ? {...l, 'status': 'claimed'} : l).toList();
          _claims.insert(0, res);
        });
        _tabs.animateTo(1);
        ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('✅ Food claimed!'), backgroundColor: kAccent));
      } else {
        setState(() => _error = res['error'] ?? 'Claim failed');
      }
    } catch (_) {
      setState(() => _error = 'Connection error');
    }
  }

  @override
  Widget build(BuildContext context) {
    final auth = context.read<AuthProvider>();
    return Scaffold(
      appBar: AppBar(
        title: const Text('🌿 Surplus IQ'),
        actions: [
          TextButton(onPressed: auth.logout, child: const Text('Logout', style: TextStyle(color: kMuted))),
        ],
        bottom: TabBar(
          controller: _tabs,
          labelColor: kAccent,
          unselectedLabelColor: kMuted,
          indicatorColor: kAccent,
          tabs: const [Tab(text: '🍱 Available'), Tab(text: '🚚 Tracking')],
        ),
      ),
      body: TabBarView(
        controller: _tabs,
        children: [_buildAvailableTab(), _buildTrackingTab()],
      ),
    );
  }

  Widget _buildAvailableTab() {
    return Column(children: [
      if (_error.isNotEmpty)
        Padding(padding: const EdgeInsets.all(12), child: Text(_error, style: const TextStyle(color: kDanger))),
      Expanded(child: FoodListingsList(listings: _listings, onClaim: _claim)),
    ]);
  }

  Widget _buildTrackingTab() {
    if (_claims.isEmpty) {
      return const Center(child: Text('No claims yet.', style: TextStyle(color: kMuted)));
    }

    // Build map markers from claims with coordinates
    final markers = _claims.where((c) {
      final coords = c['foodListingId']?['coordinates'];
      return coords?['lat'] != null && coords?['lng'] != null;
    }).map((c) {
      final coords = c['foodListingId']['coordinates'];
      return Marker(
        point: LatLng((coords['lat'] as num).toDouble(), (coords['lng'] as num).toDouble()),
        child: const Icon(Icons.location_pin, color: kAccent, size: 32),
      );
    }).toList();

    return SingleChildScrollView(
      child: Column(children: [
        if (markers.isNotEmpty)
          SizedBox(
            height: 220,
            child: FlutterMap(
              options: MapOptions(initialCenter: markers.first.point, initialZoom: 12),
              children: [
                TileLayer(urlTemplate: 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', subdomains: const ['a','b','c','d']),
                MarkerLayer(markers: markers),
              ],
            ),
          ),
        ..._claims.map((claim) => _buildClaimCard(claim)),
      ]),
    );
  }

  Widget _buildClaimCard(Map<String, dynamic> claim) {
    final status = claim['status'] ?? 'pending';
    final food   = claim['foodListingId'];
    final agent  = claim['deliveryAgent'];
    final updates = claim['deliveryUpdates'] as List? ?? [];

    final statusColor = status == 'delivered' ? kAccent : status == 'picked_up' ? const Color(0xFF60A5FA) : kWarn;
    final statusLabel = status == 'delivered' ? '✅ Delivered' : status == 'picked_up' ? '🚚 Picked Up' : '⏳ Pending';

    return Card(
      margin: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
      child: Padding(
        padding: const EdgeInsets.all(14),
        child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
          Row(mainAxisAlignment: MainAxisAlignment.spaceBetween, children: [
            Text(food?['foodName'] ?? 'Food Item', style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 15, color: kText)),
            Container(
              padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
              decoration: BoxDecoration(color: statusColor.withOpacity(0.15), borderRadius: BorderRadius.circular(12)),
              child: Text(statusLabel, style: TextStyle(color: statusColor, fontSize: 12, fontWeight: FontWeight.bold)),
            ),
          ]),
          const SizedBox(height: 6),
          Text('📍 ${food?['location'] ?? ''}', style: const TextStyle(color: kMuted, fontSize: 13)),
          Text('📦 ${food?['quantity']?.toString() ?? ''} kg', style: const TextStyle(color: kMuted, fontSize: 13)),
          const SizedBox(height: 10),
          Container(
            padding: const EdgeInsets.all(10),
            decoration: BoxDecoration(color: kSurface2, borderRadius: BorderRadius.circular(8)),
            child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
              const Text('Delivery Agent', style: TextStyle(color: kAccent, fontWeight: FontWeight.bold, fontSize: 13)),
              const SizedBox(height: 4),
              Text('👤 ${agent?['name'] ?? ''}', style: const TextStyle(color: kText, fontSize: 13)),
              Text('📞 ${agent?['phone'] ?? ''}', style: const TextStyle(color: kText, fontSize: 13)),
              Text('✉️ ${agent?['email'] ?? ''}', style: const TextStyle(color: kText, fontSize: 13)),
            ]),
          ),
          if (updates.isNotEmpty) ...[
            const SizedBox(height: 10),
            const Text('Timeline', style: TextStyle(color: kMuted, fontSize: 12)),
            const SizedBox(height: 6),
            ...updates.map((u) => Padding(
              padding: const EdgeInsets.only(left: 8, bottom: 6),
              child: Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
                Container(width: 8, height: 8, margin: const EdgeInsets.only(top: 4, right: 8),
                  decoration: const BoxDecoration(color: kAccent, shape: BoxShape.circle)),
                Expanded(child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                  Text(u['message'] ?? '', style: const TextStyle(color: kText, fontSize: 12)),
                ])),
              ]),
            )),
          ],
        ]),
      ),
    );
  }
}
