import 'package:flutter/material.dart';
import '../theme.dart';

class FoodListingsList extends StatelessWidget {
  final List<dynamic> listings;
  final Future<void> Function(String id)? onClaim;

  const FoodListingsList({super.key, required this.listings, this.onClaim});

  @override
  Widget build(BuildContext context) {
    if (listings.isEmpty) {
      return const Center(child: Padding(padding: EdgeInsets.all(32), child: Text('No listings found.', style: TextStyle(color: kMuted))));
    }
    return ListView.builder(
      shrinkWrap: true,
      physics: const NeverScrollableScrollPhysics(),
      itemCount: listings.length,
      itemBuilder: (_, i) {
        final l = listings[i];
        final isAvailable = l['status'] == 'available';
        final isDonate = l['disposition'] == 'donate';
        return Card(
          margin: const EdgeInsets.symmetric(horizontal: 12, vertical: 5),
          child: Padding(
            padding: const EdgeInsets.all(14),
            child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
              Row(mainAxisAlignment: MainAxisAlignment.spaceBetween, children: [
                Text(l['foodName'] ?? '', style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 15, color: kText)),
                Container(
                  padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
                  decoration: BoxDecoration(
                    color: isAvailable ? kAccent.withOpacity(0.15) : kDanger.withOpacity(0.15),
                    borderRadius: BorderRadius.circular(10),
                  ),
                  child: Text(l['status'] ?? '', style: TextStyle(color: isAvailable ? kAccent : kDanger, fontSize: 11)),
                ),
              ]),
              const SizedBox(height: 6),
              Text('📦 ${l['quantity']?.toString() ?? ''} kg  •  📍 ${l['location'] ?? ''}', style: const TextStyle(color: kMuted, fontSize: 13)),
              Text('⏰ ${l['expiryTime']?.toString().substring(0, 16) ?? ''}', style: const TextStyle(color: kMuted, fontSize: 12)),
              const SizedBox(height: 6),
              Container(
                padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
                decoration: BoxDecoration(
                  color: isDonate ? kAccent.withOpacity(0.1) : kSell.withOpacity(0.1),
                  borderRadius: BorderRadius.circular(10),
                ),
                child: Text(
                  isDonate ? '🤝 Donate' : '🏷️ Sell ${l['discount']?.toString() ?? '0'}% off',
                  style: TextStyle(color: isDonate ? kAccent : kSell, fontSize: 12),
                ),
              ),
              if (onClaim != null && isAvailable) ...[
                const SizedBox(height: 10),
                SizedBox(
                  width: double.infinity,
                  child: ElevatedButton(
                    onPressed: () => onClaim!(l['_id']),
                    child: const Text('Claim'),
                  ),
                ),
              ],
            ]),
          ),
        );
      },
    );
  }
}
