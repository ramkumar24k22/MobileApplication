import 'dart:convert';

class Repository {
  const Repository({
    required this.fullName,
    required this.owner,
    required this.name,
    required this.htmlUrl,
  });

  final String fullName;
  final String owner;
  final String name;
  final String htmlUrl;

  factory Repository.fromJson(Map<String, dynamic>? json) {
    final fullName = json?['fullName'] as String? ?? '';
    final parts = fullName.split('/');
    return Repository(
      fullName: fullName,
      owner: json?['owner'] as String? ?? (parts.isNotEmpty ? parts.first : ''),
      name: json?['name'] as String? ?? (parts.length > 1 ? parts[1] : ''),
      htmlUrl:
          json?['htmlUrl'] as String? ??
          (fullName.isEmpty ? '' : 'https://github.com/$fullName'),
    );
  }

  Map<String, dynamic> toJson() => {
    'fullName': fullName,
    'owner': owner,
    'name': name,
    'htmlUrl': htmlUrl,
  };
}

class Issue {
  const Issue({
    required this.id,
    required this.number,
    required this.title,
    required this.body,
    required this.state,
    required this.htmlUrl,
    required this.createdAt,
    required this.updatedAt,
    required this.comments,
    required this.repository,
    required this.labels,
  });

  final int id;
  final int number;
  final String title;
  final String body;
  final String state;
  final String htmlUrl;
  final String createdAt;
  final String updatedAt;
  final int comments;
  final Repository repository;
  final List<String> labels;

  factory Issue.fromJson(Map<String, dynamic> json) {
    final repositoryJson = json['repository'];
    final labelJson = json['labels'];
    return Issue(
      id: _asInt(json['id']),
      number: _asInt(json['number']),
      title: json['title'] as String? ?? '(untitled issue)',
      body: json['body'] as String? ?? '',
      state: json['state'] as String? ?? 'open',
      htmlUrl: json['htmlUrl'] as String? ?? '',
      createdAt: json['createdAt'] as String? ?? '',
      updatedAt: json['updatedAt'] as String? ?? '',
      comments: _asInt(json['comments']),
      repository: Repository.fromJson(
        repositoryJson is Map<String, dynamic> ? repositoryJson : null,
      ),
      labels: labelJson is List
          ? labelJson
                .map((item) => item is Map ? item['name'] : item)
                .whereType<String>()
                .toList()
          : const [],
    );
  }

  Map<String, dynamic> toJson() => {
    'id': id,
    'number': number,
    'title': title,
    'body': body,
    'state': state,
    'htmlUrl': htmlUrl,
    'createdAt': createdAt,
    'updatedAt': updatedAt,
    'comments': comments,
    'repository': repository.toJson(),
    'labels': labels.map((name) => {'name': name}).toList(),
  };

  String encodeSaved() => jsonEncode(toJson());

  static Issue? decodeSaved(String value) {
    try {
      final decoded = jsonDecode(value);
      if (decoded is Map<String, dynamic>) return Issue.fromJson(decoded);
    } on FormatException {
      return null;
    }
    return null;
  }

  static int _asInt(dynamic value) {
    if (value is int) return value;
    if (value is num) return value.toInt();
    return int.tryParse('$value') ?? 0;
  }
}
