import 'package:firstpr_mobile/main.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:shared_preferences/shared_preferences.dart';

void main() {
  testWidgets('opens Home/Dashboard directly without requiring GitHub login', (
    tester,
  ) async {
    SharedPreferences.setMockInitialValues({});
    await tester.pumpWidget(const FirstPrApp());
    await tester.pumpAndSettle();

    expect(find.text('Welcome to FirstPR'), findsOneWidget);
    expect(find.text('Explore Issues'), findsOneWidget);
    expect(find.text('Saved Issues'), findsOneWidget);
    expect(find.text('AI Help'), findsAtLeastNWidgets(1));
    expect(find.text('GitHub OAuth App Client ID'), findsNothing);
  });
}
