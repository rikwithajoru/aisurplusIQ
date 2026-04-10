import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../providers/auth_provider.dart';
import '../services/api_service.dart';
import '../theme.dart';
import '../widgets/food_listings_list.dart';
import '../widgets/csr_metrics_card.dart';

class RestaurantScreen extends StatefulWidget {
  const RestaurantScreen({super.key});
  @override State<RestaurantScreen> createState() => _RestaurantScreenState();
}

class _RestaurantScreenState extends State<RestaurantScreen> with SingleTickerProviderStateMixin {
  late TabController _tabs;
  List<dynamic> _listings = [];

  // Post form
  final _foodNameCtrl  = TextEditingController();
  final _quantityCtrl  = TextEditingController();
  final _locationCtrl  = TextEditingController();
  DateTime? _expiry;
  String _disposition = 'donate';
  final _discountCtrl = TextEditingController();
  String _postError = '';

  // Predict form
  int _dayOfWeek = 0;
  final _prevQtyCtrl = TextEditingController();
  final _demandCtrl  = TextEditingController();
  double? _predicted;
  String? _decision;
  String _predictError = '';

  @override
  void initState() {
    super.initState();
    _tabs = TabController(length: 4, vsync: this);
    _loadListings();
  }

  Future<void> _loadListings() async {
    try {
      final data = await ApiService.getFoodListings();
      setState(() => _listings = data);
    } catch (_) {}
  }

  Future<void> _postListing() async {
    setState(() => _postError = '');
    if (_foodNameCtrl.text.isEmpty || _quantityCtrl.text.isEmpty || _locationCtrl.text.isEmpty || _expiry == null) {
      setState(() => _postError = 'All fields are required'); return;
    }
    try {
      final res = await ApiService.postFoodListing({
        'foodName': _foodNameCtrl.text,
        'quantity': double.parse(_quantityCtrl.text),
        'expiryTime': _expiry!.toIso8601String(),
        'location': _locationCtrl.text,
        'disposition': _disposition,
        'discount': _disposition == 'sell' ? int.tryParse(_discountCtrl.text) ?? 0 : 0,
      });
      if (res['_id'] != null) {
        setState(() { _listings.insert(0, res); });
        _foodNameCtrl.clear(); _quantityCtrl.clear(); _locationCtrl.clear(); _discountCtrl.clear();
        setState(() { _expiry = null; _disposition = 'donate'; });
        ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('✅ Listing posted!'), backgroundColor: kAccent));
        _tabs.animateTo(2);
      } else {
        setState(() => _postError = res['error'] ?? 'Failed to post');
      }
    } catch (_) {
      setState(() => _postError = 'Connection error');
    }
  }

  Future<void> _predict() async {
    setState(() { _predictError = ''; _predicted = null; _decision = null; });
    try {
      final res = await ApiService.predictSurplus(_dayOfWeek, double.parse(_prevQtyCtrl.text), double.parse(_demandCtrl.text));
      if (res['predicted_surplus'] != null) {
        setState(() => _predicted = (res['predicted_surplus'] as num).toDouble());
      } else {
        setState(() => _predictError = res['error'] ?? 'Prediction failed');
      }
    } catch (_) {
      setState(() => _predictError = 'ML service unavailable');
    }
  }

  @override
  Widget build(BuildContext context) {
    final auth = context.read<AuthProvider>();
    return Scaffold(
      appBar: AppBar(
        title: const Text('🌿 Surplus IQ'),
        actions: [
          Padding(padding: const EdgeInsets.only(right: 8),
            child: TextButton(onPressed: auth.logout, child: const Text('Logout', style: TextStyle(color: kMuted)))),
        ],
        bottom: TabBar(
          controller: _tabs,
          labelColor: kAccent,
          unselectedLabelColor: kMuted,
          indicatorColor: kAccent,
          tabs: const [Tab(text: '🍱 Post'), Tab(text: '🤖 Predict'), Tab(text: '📋 Listings'), Tab(text: '🌱 CSR')],
        ),
      ),
      body: TabBarView(
        controller: _tabs,
        children: [_buildPostTab(), _buildPredictTab(), _buildListingsTab(), const CsrMetricsCard()],
      ),
    );
  }

  Widget _buildPostTab() {
    return SingleChildScrollView(
      padding: const EdgeInsets.all(16),
      child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
        _field(_foodNameCtrl, 'Food Name'),
        const SizedBox(height: 12),
        _field(_quantityCtrl, 'Quantity (kg)', type: TextInputType.number),
        const SizedBox(height: 12),
        _field(_locationCtrl, 'Location'),
        const SizedBox(height: 12),
        OutlinedButton.icon(
          style: OutlinedButton.styleFrom(foregroundColor: kAccent, side: const BorderSide(color: kBorder), minimumSize: const Size(double.infinity, 48)),
          icon: const Icon(Icons.calendar_today, size: 16),
          label: Text(_expiry == null ? 'Pick Expiry Date & Time' : _expiry.toString().substring(0, 16)),
          onPressed: () async {
            final date = await showDatePicker(context: context, initialDate: DateTime.now(), firstDate: DateTime.now(), lastDate: DateTime.now().add(const Duration(days: 30)));
            if (date == null) return;
            final time = await showTimePicker(context: context, initialTime: TimeOfDay.now());
            if (time == null) return;
            setState(() => _expiry = DateTime(date.year, date.month, date.day, time.hour, time.minute));
          },
        ),
        const SizedBox(height: 12),
        const Text('Disposition', style: TextStyle(color: kMuted, fontSize: 13)),
        const SizedBox(height: 6),
        Row(children: [
          _dispChip('donate', '🤝 Donate'),
          const SizedBox(width: 10),
          _dispChip('sell', '🏷️ Sell'),
        ]),
        if (_disposition == 'sell') ...[
          const SizedBox(height: 12),
          _field(_discountCtrl, 'Discount %', type: TextInputType.number),
        ],
        if (_postError.isNotEmpty) ...[
          const SizedBox(height: 8),
          Text(_postError, style: const TextStyle(color: kDanger, fontSize: 13)),
        ],
        const SizedBox(height: 20),
        ElevatedButton(onPressed: _postListing, child: const Text('Post Listing')),
      ]),
    );
  }

  Widget _buildPredictTab() {
    final days = ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
    return SingleChildScrollView(
      padding: const EdgeInsets.all(16),
      child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
        const Text('Day of Week', style: TextStyle(color: kMuted, fontSize: 13)),
        const SizedBox(height: 8),
        Wrap(spacing: 8, children: List.generate(7, (i) => ChoiceChip(
          label: Text(days[i].substring(0, 3)),
          selected: _dayOfWeek == i,
          selectedColor: kAccent,
          labelStyle: TextStyle(color: _dayOfWeek == i ? kBg : kText, fontSize: 12),
          backgroundColor: kSurface2,
          onSelected: (_) => setState(() => _dayOfWeek = i),
        ))),
        const SizedBox(height: 12),
        _field(_prevQtyCtrl, 'Previous Quantity (kg)', type: TextInputType.number),
        const SizedBox(height: 12),
        _field(_demandCtrl, 'Expected Demand (kg)', type: TextInputType.number),
        if (_predictError.isNotEmpty) ...[
          const SizedBox(height: 8),
          Text(_predictError, style: const TextStyle(color: kDanger, fontSize: 13)),
        ],
        const SizedBox(height: 20),
        ElevatedButton(onPressed: _predict, child: const Text('Predict Surplus')),
        if (_predicted != null) ...[
          const SizedBox(height: 20),
          Container(
            padding: const EdgeInsets.all(16),
            decoration: BoxDecoration(color: kSurface, borderRadius: BorderRadius.circular(10), border: Border.all(color: kBorder)),
            child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
              Text('Predicted Surplus: ${_predicted!.toStringAsFixed(2)} kg', style: const TextStyle(color: kAccent, fontWeight: FontWeight.bold, fontSize: 16)),
              if (_predicted! > 0) ...[
                const SizedBox(height: 12),
                const Text('What would you like to do?', style: TextStyle(color: kMuted, fontSize: 13)),
                const SizedBox(height: 10),
                Row(children: [
                  _decisionChip('donate', '🤝 Donate'),
                  const SizedBox(width: 10),
                  _decisionChip('sell', '🏷️ Sell'),
                ]),
                if (_decision != null) ...[
                  const SizedBox(height: 10),
                  Text('✅ Decision set to ${_decision!.toUpperCase()} — go to Post tab to list it.',
                    style: const TextStyle(color: kAccent, fontSize: 13)),
                ],
              ],
            ]),
          ),
        ],
      ]),
    );
  }

  Widget _buildListingsTab() {
    return FoodListingsList(listings: _listings);
  }

  Widget _field(TextEditingController ctrl, String hint, {TextInputType type = TextInputType.text}) {
    return TextField(controller: ctrl, keyboardType: type, decoration: InputDecoration(hintText: hint));
  }

  Widget _dispChip(String value, String label) {
    final selected = _disposition == value;
    return GestureDetector(
      onTap: () => setState(() => _disposition = value),
      child: Container(
        padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 10),
        decoration: BoxDecoration(
          color: selected ? kAccent : kSurface2,
          borderRadius: BorderRadius.circular(8),
          border: Border.all(color: selected ? kAccent : kBorder),
        ),
        child: Text(label, style: TextStyle(color: selected ? kBg : kText, fontWeight: FontWeight.bold)),
      ),
    );
  }

  Widget _decisionChip(String value, String label) {
    final selected = _decision == value;
    return GestureDetector(
      onTap: () => setState(() => _decision = value),
      child: Container(
        padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 10),
        decoration: BoxDecoration(
          color: selected ? kAccent : kSurface2,
          borderRadius: BorderRadius.circular(8),
          border: Border.all(color: selected ? kAccent : kBorder),
        ),
        child: Text(label, style: TextStyle(color: selected ? kBg : kText, fontWeight: FontWeight.bold)),
      ),
    );
  }
}
