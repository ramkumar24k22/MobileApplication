// This is a basic Flutter widget test.
//
// To perform an interaction with a widget in your test, use the WidgetTester
// utility in the flutter_test package. For example, you can send tap and scroll
// gestures. You can also use WidgetTester to find child widgets in the widget
// tree, read text, and verify that the values of widget properties are correct.

import 'package:flutter_test/flutter_test.dart';
import 'package:flutter/widgets.dart';
import 'package:first_branch/main.dart';

void main() {
  testWidgets('App shows FirstBranch dashboard navigation', (tester) async {
    await tester.binding.setSurfaceSize(const Size(1200, 800));
    addTearDown(() => tester.binding.setSurfaceSize(null));
    await tester.pumpWidget(const FirstBranchApp());

    expect(find.text('FirstBranch'), findsOneWidget);
    expect(find.text('Dashboard'), findsWidgets);
    expect(find.text('Explore Issues'), findsOneWidget);
  });
}
