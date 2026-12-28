import 'package:firstpr_mobile/models/issue.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  test('parses API labels and round-trips saved issues', () {
    final issue = Issue.fromJson({
      'id': 42,
      'number': 7,
      'title': 'Add a first-run guide',
      'body': 'Description',
      'state': 'open',
      'htmlUrl': 'https://github.com/acme/project/issues/7',
      'createdAt': '2026-01-01T00:00:00Z',
      'updatedAt': '2026-01-02T00:00:00Z',
      'comments': 3,
      'repository': {
        'fullName': 'acme/project',
        'owner': 'acme',
        'name': 'project',
        'htmlUrl': 'https://github.com/acme/project',
      },
      'labels': [
        {'name': 'good first issue'},
      ],
    });

    final restored = Issue.decodeSaved(issue.encodeSaved());
    expect(restored?.repository.fullName, 'acme/project');
    expect(restored?.labels, ['good first issue']);
    expect(Issue.decodeSaved('{bad json'), isNull);
  });
}
