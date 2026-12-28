import 'package:firstpr_mobile/main.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:shared_preferences/shared_preferences.dart';

void main() {
  testWidgets('shows GitHub login when there is no saved session', (
    tester,
  ) async {
    SharedPreferences.setMockInitialValues({});
    await tester.pumpWidget(const FirstPrApp());
    await tester.pumpAndSettle();

    expect(find.text('Welcome to FirstPR'), findsOneWidget);
    expect(find.text('GitHub OAuth App Client ID'), findsOneWidget);
    expect(find.text('Continue with GitHub'), findsOneWidget);
    expect(
      find.text('Create an OAuth App and enable Device Flow'),
      findsOneWidget,
    );
  });
}
