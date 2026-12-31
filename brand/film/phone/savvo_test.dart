import 'dart:io';
import 'dart:ui' as ui;

import 'package:flutter/cupertino.dart';
import 'package:flutter/rendering.dart';
import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:savvo/app.dart';
import 'package:savvo/data/models/category.dart';
import 'package:savvo/data/models/transaction.dart';
import 'package:savvo/features/recap/recap.dart';
import 'package:savvo/features/sms/sms_importer.dart';

import '../helpers.dart';

const out = String.fromEnvironment('OUT');
const frames = 120; // five seconds
const paidAt = 22;

/// Films Savvo's real Home screen while a bank text arrives. ../phone.sh runs it inside Savvo's own project.
void main() {
  testWidgets('film', (tester) async {
    debugDisableShadows = false;
    await tester.runAsync(() async {
      Future<void> font(String family, String asset) async {
        final l = FontLoader(family)..addFont(rootBundle.load(asset));
        await l.load();
      }

      await font('Figtree', 'assets/fonts/Figtree-Variable.ttf');
      await font('Tenor Sans', 'assets/fonts/TenorSans-Regular.ttf');
      await font(
        'packages/cupertino_icons/CupertinoIcons',
        'packages/cupertino_icons/assets/CupertinoIcons.ttf',
      );
    });
    const dpr = 3.0;
    tester.view.physicalSize = const Size(1080, 2400);
    tester.view.devicePixelRatio = dpr;
    tester.view.padding = const FakeViewPadding(
      top: 40 * dpr,
      bottom: 20 * dpr,
    );
    tester.view.viewPadding = const FakeViewPadding(
      top: 40 * dpr,
      bottom: 20 * dpr,
    );

    final now = DateTime(2026, 12, 22, 20, 41);
    const categories = {
      'food': Category.food,
      'groceries': Category.groceries,
      'travel': Category.travel,
      'health': Category.health,
      'shopping': Category.shopping,
      'bills': Category.bills,
      'fun': Category.entertainment,
    };
    // What was paid on each day of the month. All made up.
    const month = <int, List<(int, String, String)>>{
      1: [
        (80, 'Tiffin centre', 'food'),
        (320, 'Vegetable market', 'groceries'),
        (240, 'Auto', 'travel'),
      ],
      2: [(180, 'Bakery', 'food')],
      3: [(620, 'Medical shop', 'health'), (300, 'Tiffin centre', 'food')],
      4: [
        (540, 'Vegetable market', 'groceries'),
        (150, 'Metro', 'travel'),
        (260, 'Book stall', 'shopping'),
        (290, 'Dosa corner', 'food'),
      ],
      5: [(210, 'Auto', 'travel'), (100, 'Tea stall', 'food')],
      6: [
        (980, 'Movie night', 'fun'),
        (380, 'Dosa corner', 'food'),
        (120, 'Metro', 'travel'),
      ],
      7: [(260, 'Bakery', 'food')],
      8: [
        (420, 'Vegetable market', 'groceries'),
        (200, 'Auto', 'travel'),
        (120, 'Tea stall', 'food'),
      ],
      9: [(120, 'Metro', 'travel')],
      10: [(399, 'Phone bill', 'bills'), (161, 'Tiffin centre', 'food')],
      11: [
        (640, 'Shoe shop', 'shopping'),
        (340, 'Dosa corner', 'food'),
        (200, 'Auto', 'travel'),
      ],
      12: [
        (760, 'Vegetable market', 'groceries'),
        (430, 'Dinner with friends', 'food'),
        (250, 'Auto', 'travel'),
        (200, 'Bakery', 'food'),
      ],
      13: [(280, 'Tiffin centre', 'food'), (100, 'Tea stall', 'food')],
      14: [
        (520, 'Gift shop', 'shopping'),
        (220, 'Auto', 'travel'),
        (120, 'Tea stall', 'food'),
      ],
      15: [(90, 'Metro', 'travel')],
      16: [(450, 'Vegetable market', 'groceries'), (240, 'Bakery', 'food')],
      17: [(350, 'Medical shop', 'health'), (100, 'Metro', 'travel')],
      18: [
        (560, 'Electricity', 'bills'),
        (380, 'Dosa corner', 'food'),
        (260, 'Auto', 'travel'),
        (120, 'Tea stall', 'food'),
      ],
      19: [
        (620, 'Book stall', 'shopping'),
        (240, 'Bakery', 'food'),
        (120, 'Metro', 'travel'),
      ],
      20: [(240, 'Tiffin centre', 'food')],
      21: [
        (580, 'Vegetable market', 'groceries'),
        (320, 'Dosa corner', 'food'),
        (200, 'Auto', 'travel'),
      ],
      22: [(60, 'Tea stall', 'food')],
    };
    var id = 0;
    final stores = await makeStores(
      now: now,
      prefs: {
        'theme_mode': 'dark',
        'monthly_income_paise': 6000000,
        'monthly_budget_paise': 2200000,
        'sms_enabled': true,
        'permission_prompt_ms': now.millisecondsSinceEpoch,
        'balance_watch_since_ms': now.millisecondsSinceEpoch,
        'added_by_hand': true,
        'insights_visited': true,
      },
      transactions: [
        for (final MapEntry(key: day, value: list) in month.entries)
          for (final (i, (rupees, payee, cat)) in list.indexed)
            Transaction(
              id: 't${id++}',
              amountPaise: rupees * 100,
              payee: payee,
              category: categories[cat]!,
              date: DateTime(2026, 12, day, 9 + i * 3, 12),
              source: TransactionSource.sms,
            ),
      ],
    );
    final key = GlobalKey();
    await tester.pumpWidget(
      RepaintBoundary(
        key: key,
        child: SavvoApp(
          store: stores.store,
          settings: stores.settings,
          sms: stores.sms,
          notifications: stores.notifications,
          usage: stores.usage,
          reminders: stores.reminders,
          categories: stores.categories,
          showIntro: false,
        ),
      ),
    );
    await stores.sms.enable();
    await tester.pumpAndSettle();

    // No setup cards or recap line: only the month.
    await stores.categories.learn('Tea stall', Category.food);
    for (var i = 0; i < 9; i++) {
      final r = RecapShelf.fresh(
        stores.store.transactions,
        now: now,
        seen: stores.settings.seenRecaps,
        cycle: stores.settings.cycle,
      );
      if (r == null) break;
      await stores.settings.markRecapSeen(r.id);
    }
    await tester.pumpAndSettle();

    final dir = Directory(out)..createSync(recursive: true);
    for (var f = 1; f <= frames; f++) {
      if (f == paidAt) {
        stores.smsSource.receive(
          SmsMessage(
            sender: 'VM-HDFCBK-S',
            body:
                'Sent Rs.420.00\nFrom HDFC Bank A/C *1234\nTo CORNER CAFE\n'
                'On 22/12/26\nRef 634512345678',
            received: now,
          ),
        );
        for (var i = 0; i < 6; i++) {
          await tester.pump();
        }
      }
      await tester.pump(const Duration(microseconds: 1000000 ~/ 24));
      await tester.runAsync(() async {
        final b =
            key.currentContext!.findRenderObject()! as RenderRepaintBoundary;
        final ui.Image image = await b.toImage(pixelRatio: dpr * 2);
        final bytes = await image.toByteData(format: ui.ImageByteFormat.png);
        File(
          '${dir.path}/${f.toString().padLeft(3, '0')}.png',
        ).writeAsBytesSync(bytes!.buffer.asUint8List());
        image.dispose();
      });
    }
    final newest = stores.store.transactions.reduce(
      (a, b) => a.date.isAfter(b.date) ? a : b,
    );
    expect(
      (newest.payee, newest.amountPaise, newest.categoryId),
      ('Corner Cafe', 42000, 'food'),
    );
    await tester.pumpAndSettle(
      const Duration(milliseconds: 100),
      EnginePhase.sendSemanticsUpdate,
      const Duration(seconds: 20),
    );
    debugDisableShadows = true;
    tester.view.reset();
  }, timeout: const Timeout(Duration(minutes: 5)));
}
