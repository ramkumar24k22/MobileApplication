import 'package:material_ui/material_ui.dart';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'package:url_launcher/url_launcher.dart';

import 'models/issue.dart';
import 'screens/ai_assistant_sheet.dart';
import 'screens/login_page.dart';
import 'screens/profile_page.dart';
import 'services/api_client.dart';
import 'services/github_auth_service.dart';

const _background = Color(0xFF0D1117);
const _surface = Color(0xFF161B22);
const _border = Color(0xFF30363D);
const _muted = Color(0xFF8B949E);
const _secureStorage = FlutterSecureStorage();
const _labels = ['good first issue', 'help wanted'];
const _languages = [
  'JavaScript',
  'TypeScript',
  'Python',
  'Java',
  'C++',
  'C',
  'C#',
  'Go',
  'Rust',
  'Ruby',
  'PHP',
  'Swift',
  'Kotlin',
  'Dart',
  'HTML',
  'CSS',
];

void main() {
  runApp(const FirstPrApp());
}

class FirstPrApp extends StatelessWidget {
  const FirstPrApp({super.key});

  @override
  Widget build(BuildContext context) {
    const scheme = ColorScheme.dark(
      primary: Color(0xFF58A6FF),
      secondary: Color(0xFF3FB950),
      surface: _surface,
      error: Color(0xFFF85149),
    );
    return MaterialApp(
      title: 'FirstPR',
      debugShowCheckedModeBanner: false,
      theme: ThemeData(
        colorScheme: scheme,
        scaffoldBackgroundColor: _background,
        appBarTheme: const AppBarTheme(
          backgroundColor: _background,
          foregroundColor: Color(0xFFE6EDF3),
          surfaceTintColor: Colors.transparent,
        ),
        cardTheme: CardThemeData(
          color: _surface,
          shape: RoundedRectangleBorder(
            side: const BorderSide(color: _border),
            borderRadius: BorderRadius.circular(14),
          ),
        ),
        inputDecorationTheme: InputDecorationTheme(
          filled: true,
          fillColor: _background,
          hintStyle: const TextStyle(color: _muted),
          border: OutlineInputBorder(
            borderRadius: BorderRadius.circular(12),
            borderSide: const BorderSide(color: _border),
          ),
          enabledBorder: OutlineInputBorder(
            borderRadius: BorderRadius.circular(12),
            borderSide: const BorderSide(color: _border),
          ),
        ),
        navigationBarTheme: const NavigationBarThemeData(
          backgroundColor: _surface,
          indicatorColor: Color(0xFF1F6FEB),
          labelTextStyle: WidgetStatePropertyAll(TextStyle(fontSize: 11)),
        ),
        useMaterial3: true,
      ),
      home: const FirstPrHome(),
    );
  }
}

class FirstPrHome extends StatefulWidget {
  const FirstPrHome({super.key});

  @override
  State<FirstPrHome> createState() => _FirstPrHomeState();
}

class _FirstPrHomeState extends State<FirstPrHome> {
  int _tab = 0;
  String _apiBaseUrl = '';
  String _githubClientId = '';
  String _search = '';
  String _sort = 'newest';
  List<String> _selectedLabels = List.of(_labels);
  List<Issue> _issues = [];
  List<Issue> _savedIssues = [];
  Map<String, dynamic>? _stats;
  bool _loading = false;
  String? _error;
  String? _authError;
  GitHubProfile? _profile;
  bool _ready = false;
  final GitHubAuthService _githubAuth = GitHubAuthService();

  ApiClient get _api => ApiClient(_apiBaseUrl);

  @override
  void initState() {
    super.initState();
    _loadPreferences();
  }

  Future<void> _loadPreferences() async {
    final prefs = await SharedPreferences.getInstance();
    final savedJson = prefs.getStringList('saved_issues') ?? [];
    final clientId = prefs.getString('github_oauth_client_id') ?? '';
    final signedIn = prefs.getBool('github_signed_in') ?? false;
    String? token;
    GitHubProfile? profile;
    String? authError;
    if (signedIn) {
      token = await _secureStorage.read(key: 'github_access_token');
      if (token != null) {
        try {
          profile = await _githubAuth.fetchProfile(token);
        } on Exception catch (error) {
          authError = 'Could not load your GitHub profile: $error';
        }
      }
    }
    setState(() {
      _apiBaseUrl = prefs.getString('api_base_url') ?? '';
      _githubClientId = clientId;
      _savedIssues = savedJson
          .map(Issue.decodeSaved)
          .whereType<Issue>()
          .toList();
      _profile = profile;
      _authError = authError;
      _ready = true;
    });
    if (profile != null) await _refresh();
  }

  Future<void> _handleSignedIn(
    String accessToken,
    GitHubProfile profile,
  ) async {
    await _secureStorage.write(key: 'github_access_token', value: accessToken);
    final preferences = await SharedPreferences.getInstance();
    await preferences.setBool('github_signed_in', true);
    if (!mounted) return;
    setState(() {
      _profile = profile;
      _authError = null;
      _tab = 0;
    });
    await _refresh();
  }

  Future<void> _signOut() async {
    await _secureStorage.delete(key: 'github_access_token');
    final preferences = await SharedPreferences.getInstance();
    await preferences.setBool('github_signed_in', false);
    if (!mounted) return;
    setState(() {
      _profile = null;
      _tab = 0;
      _issues = [];
      _stats = null;
    });
  }

  Future<void> _refresh({List<String>? languages}) async {
    if (languages != null) _languagesFilter = languages;
    if (_apiBaseUrl.isEmpty) {
      setState(() {
        _error = 'Add your backend URL in Settings to load live GitHub issues.';
        _issues = [];
        _stats = null;
      });
      return;
    }
    setState(() {
      _loading = true;
      _error = null;
    });
    try {
      final results = await Future.wait([
        _api.fetchIssues(
          query: _search,
          labels: _selectedLabels,
          languages: _languagesFilter,
          sort: _tab == 0 ? 'recently_updated' : _sort,
          perPage: _tab == 0 ? 6 : 20,
        ),
        _api.fetchStats(),
      ]);
      if (!mounted) return;
      setState(() {
        _issues = results[0] as List<Issue>;
        _stats = results[1] as Map<String, dynamic>;
      });
    } on ApiException catch (error) {
      if (!mounted) return;
      setState(() => _error = error.message);
    } catch (error) {
      if (!mounted) return;
      setState(() => _error = 'Unable to load issues: $error');
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  Future<void> _toggleSaved(Issue issue) async {
    final exists = _savedIssues.any((item) => item.id == issue.id);
    final updated = exists
        ? _savedIssues.where((item) => item.id != issue.id).toList()
        : [issue, ..._savedIssues];
    final prefs = await SharedPreferences.getInstance();
    await prefs.setStringList(
      'saved_issues',
      updated.map((item) => item.encodeSaved()).toList(),
    );
    if (mounted) setState(() => _savedIssues = updated);
  }

  Future<void> _saveApiUrl(String value) async {
    final normalized = value.trim().replaceAll(RegExp(r'/+$'), '');
    if (normalized.isNotEmpty) {
      final uri = Uri.tryParse(normalized);
      if (uri == null || !uri.hasAuthority || uri.scheme != 'https') {
        throw const FormatException(
          'Enter a complete HTTPS backend URL, such as https://api.example.com',
        );
      }
    }
    final prefs = await SharedPreferences.getInstance();
    await prefs.setString('api_base_url', normalized);
    setState(() {
      _apiBaseUrl = normalized;
      _tab = 0;
    });
    await _refresh();
  }

  Future<void> _showSettings() async {
    final controller = TextEditingController(text: _apiBaseUrl);
    String? validationError;
    await showDialog<void>(
      context: context,
      builder: (dialogContext) => StatefulBuilder(
        builder: (context, updateDialog) => AlertDialog(
          backgroundColor: _surface,
          title: const Text('Backend settings'),
          content: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              const Text(
                'Enter the base URL of your deployed FirstPR API. Do not include /api.',
                style: TextStyle(color: _muted, height: 1.4),
              ),
              const SizedBox(height: 14),
              TextField(
                controller: controller,
                keyboardType: TextInputType.url,
                autocorrect: false,
                decoration: const InputDecoration(
                  labelText: 'API base URL',
                  hintText: 'https://api.example.com',
                ),
              ),
              if (validationError != null) ...[
                const SizedBox(height: 8),
                Text(
                  validationError!,
                  style: const TextStyle(color: Color(0xFFF85149)),
                ),
              ],
              const SizedBox(height: 10),
              const Text(
                'Use an HTTPS URL for a deployed backend that your phone can reach.',
                style: TextStyle(color: _muted, fontSize: 12, height: 1.4),
              ),
            ],
          ),
          actions: [
            TextButton(
              onPressed: () => Navigator.pop(dialogContext),
              child: const Text('Cancel'),
            ),
            FilledButton(
              onPressed: () async {
                try {
                  await _saveApiUrl(controller.text);
                  if (dialogContext.mounted) Navigator.pop(dialogContext);
                } on FormatException catch (error) {
                  updateDialog(() => validationError = error.message);
                }
              },
              child: const Text('Save'),
            ),
          ],
        ),
      ),
    );
    controller.dispose();
  }

  Future<void> _showIssue(Issue issue) async {
    await showModalBottomSheet<void>(
      context: context,
      isScrollControlled: true,
      backgroundColor: _surface,
      builder: (context) => SafeArea(
        child: Padding(
          padding: const EdgeInsets.fromLTRB(20, 12, 20, 28),
          child: SingleChildScrollView(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Center(
                  child: Container(
                    width: 40,
                    height: 4,
                    decoration: BoxDecoration(
                      color: _muted,
                      borderRadius: BorderRadius.circular(4),
                    ),
                  ),
                ),
                const SizedBox(height: 20),
                Text(
                  issue.repository.fullName,
                  style: const TextStyle(color: _muted),
                ),
                const SizedBox(height: 8),
                Text(
                  issue.title,
                  style: Theme.of(context).textTheme.titleLarge,
                ),
                const SizedBox(height: 12),
                Wrap(
                  spacing: 8,
                  runSpacing: 8,
                  children: issue.labels
                      .map((label) => _IssueLabel(label: label))
                      .toList(),
                ),
                const SizedBox(height: 16),
                Text(
                  issue.body.isEmpty ? 'No issue description.' : issue.body,
                  maxLines: 14,
                  overflow: TextOverflow.ellipsis,
                  style: const TextStyle(color: Color(0xFFC9D1D9), height: 1.5),
                ),
                const SizedBox(height: 18),
                Row(
                  children: [
                    Expanded(
                      child: OutlinedButton.icon(
                        onPressed: () => _toggleSaved(issue),
                        icon: Icon(
                          _isSaved(issue)
                              ? Icons.bookmark
                              : Icons.bookmark_border,
                        ),
                        label: Text(_isSaved(issue) ? 'Saved' : 'Save issue'),
                      ),
                    ),
                    const SizedBox(width: 10),
                    Expanded(
                      child: FilledButton.icon(
                        onPressed: () => _openUrl(issue.htmlUrl),
                        icon: const Icon(Icons.open_in_new),
                        label: const Text('Open on GitHub'),
                      ),
                    ),
                  ],
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }

  bool _isSaved(Issue issue) => _savedIssues.any((item) => item.id == issue.id);

  Future<void> _openUrl(String value) async {
    final uri = Uri.tryParse(value);
    if (uri == null ||
        !await launchUrl(uri, mode: LaunchMode.externalApplication)) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('Could not open this GitHub link.')),
        );
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    if (!_ready) {
      return const Scaffold(body: Center(child: CircularProgressIndicator()));
    }
    final titles = [
      'FirstPR',
      'Explore issues',
      'Saved issues',
      'Profile',
      'Settings',
    ];
    final activeProfile =
        _profile ??
        const GitHubProfile(
          login: 'guest',
          name: 'Student Contributor',
          avatarUrl: '',
          htmlUrl: 'https://github.com',
          bio: 'Browsing beginner-friendly GitHub issues without signing in.',
          publicRepos: 0,
          followers: 0,
        );
    return Scaffold(
      appBar: AppBar(
        title: Text(titles[_tab]),
        actions: [
          if (_tab < 2)
            IconButton(
              tooltip: 'Refresh',
              onPressed: _loading ? null : _refresh,
              icon: const Icon(Icons.refresh),
            ),
          if (_tab == 3 && _profile == null)
            TextButton.icon(
              onPressed: () {
                Navigator.of(context).push(
                  MaterialPageRoute<void>(
                    builder: (_) => LoginPage(
                      authService: _githubAuth,
                      initialClientId: _githubClientId,
                      initialError: _authError,
                      onSignedIn: (token, profile) async {
                        await _handleSignedIn(token, profile);
                        if (context.mounted) Navigator.of(context).pop();
                      },
                      onClientIdSaved: (clientId) {
                        setState(() => _githubClientId = clientId);
                      },
                    ),
                  ),
                );
              },
              icon: const Icon(Icons.login, size: 16),
              label: const Text('Sign in'),
            ),
          if (_tab == 3)
            IconButton(
              tooltip: 'Edit API URL',
              onPressed: _showSettings,
              icon: const Icon(Icons.edit),
            ),
        ],
      ),
      body: IndexedStack(
        index: _tab,
        children: [
          _dashboard(),
          _explore(),
          _saved(),
          ProfilePage(
            profile: activeProfile,
            savedCount: _savedIssues.length,
            onSignOut: () {
              _signOut();
            },
            onOpenUrl: _openUrl,
          ),
          _settings(),
        ],
      ),
      floatingActionButton: FloatingActionButton.extended(
        backgroundColor: const Color(0xFF0C1A2E),
        foregroundColor: const Color(0xFF22D3EE),
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(30),
          side: const BorderSide(color: Color(0xFF22D3EE)),
        ),
        onPressed: () => showAiHelpAssistant(
          context,
          githubUsername: _profile?.login ?? '',
        ),
        icon: const Icon(Icons.auto_awesome, size: 18),
        label: const Text('AI Help'),
      ),
      bottomNavigationBar: NavigationBar(
        selectedIndex: _tab,
        onDestinationSelected: (index) {
          setState(() => _tab = index);
          if (index == 0 || index == 1) _refresh();
        },
        destinations: const [
          NavigationDestination(
            icon: Icon(Icons.dashboard_outlined),
            selectedIcon: Icon(Icons.dashboard),
            label: 'Home',
          ),
          NavigationDestination(icon: Icon(Icons.search), label: 'Explore'),
          NavigationDestination(
            icon: Icon(Icons.bookmark_border),
            selectedIcon: Icon(Icons.bookmark),
            label: 'Saved',
          ),
          NavigationDestination(
            icon: Icon(Icons.person_outline),
            selectedIcon: Icon(Icons.person),
            label: 'Profile',
          ),
          NavigationDestination(
            icon: Icon(Icons.settings_outlined),
            selectedIcon: Icon(Icons.settings),
            label: 'Settings',
          ),
        ],
      ),
    );
  }

  Widget _dashboard() {
    final gfi = _stats?['goodFirstIssueCount'];
    final hw = _stats?['helpWantedCount'];
    final gfiVal = gfi is num ? gfi.toInt() : 0;
    final hwVal = hw is num ? hw.toInt() : 0;
    final total = (gfiVal + hwVal) == 0 ? 1 : (gfiVal + hwVal);
    final gfiFlex = (gfiVal / total * 100).round().clamp(1, 99);
    final hwFlex = 100 - gfiFlex;

    return RefreshIndicator(
      onRefresh: _refresh,
      child: ListView(
        padding: const EdgeInsets.fromLTRB(16, 16, 16, 88),
        children: [
          // Welcome Hero Card
          Container(
            padding: const EdgeInsets.all(18),
            decoration: BoxDecoration(
              gradient: const LinearGradient(
                begin: Alignment.topLeft,
                end: Alignment.bottomRight,
                colors: [Color(0xFF0C1A2E), Color(0xFF161B22), Color(0xFF0D1117)],
              ),
              borderRadius: BorderRadius.circular(16),
              border: Border.all(color: const Color(0xFF30363D)),
            ),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Container(
                  padding: const EdgeInsets.symmetric(
                    horizontal: 10,
                    vertical: 4,
                  ),
                  decoration: BoxDecoration(
                    color: const Color(0xFF238636).withValues(alpha: 0.18),
                    borderRadius: BorderRadius.circular(20),
                    border: Border.all(
                      color: const Color(0xFF2EA043).withValues(alpha: 0.45),
                    ),
                  ),
                  child: const Text(
                    'FirstPR v1.1 · Student Workspace',
                    style: TextStyle(
                      color: Color(0xFF3FB950),
                      fontSize: 11,
                      fontWeight: FontWeight.w600,
                    ),
                  ),
                ),
                const SizedBox(height: 12),
                Text(
                  _profile != null
                      ? 'Welcome back, @${_profile!.login}'
                      : 'Welcome to FirstPR',
                  style: Theme.of(context).textTheme.titleLarge?.copyWith(
                    fontWeight: FontWeight.w700,
                  ),
                ),
                const SizedBox(height: 6),
                const Text(
                  'Track your contributions, explore beginner-friendly GitHub issues, and chat with the AI Help Assistant.',
                  style: TextStyle(color: _muted, height: 1.4, fontSize: 13),
                ),
                const SizedBox(height: 14),
                Wrap(
                  spacing: 8,
                  runSpacing: 8,
                  children: [
                    FilledButton.icon(
                      style: FilledButton.styleFrom(
                        backgroundColor: const Color(0xFF238636),
                        foregroundColor: Colors.white,
                      ),
                      onPressed: () {
                        setState(() => _tab = 1);
                        _refresh();
                      },
                      icon: const Icon(Icons.explore_outlined, size: 16),
                      label: const Text('Explore Issues'),
                    ),
                    OutlinedButton.icon(
                      onPressed: () => showAiHelpAssistant(
                        context,
                        githubUsername: _profile?.login ?? '',
                      ),
                      icon: const Icon(
                        Icons.auto_awesome,
                        size: 16,
                        color: Color(0xFF22D3EE),
                      ),
                      label: const Text('AI Help'),
                    ),
                    OutlinedButton.icon(
                      onPressed: () => setState(() => _tab = 3),
                      icon: const Icon(Icons.person_outline, size: 16),
                      label: const Text('Profile'),
                    ),
                  ],
                ),
              ],
            ),
          ),
          const SizedBox(height: 12),

          // KPI Cards Grid
          Row(
            children: [
              Expanded(
                child: _MetricCard(
                  title: 'Saved Issues',
                  value: '${_savedIssues.length}',
                  accent: const Color(0xFF22D3EE),
                ),
              ),
              const SizedBox(width: 10),
              Expanded(
                child: _MetricCard(
                  title: 'Public Repos',
                  value: '${_profile?.publicRepos ?? 0}',
                  accent: const Color(0xFF3FB950),
                ),
              ),
            ],
          ),
          if (_stats != null) ...[
            const SizedBox(height: 10),
            Row(
              children: [
                Expanded(
                  child: _MetricCard(
                    title: 'Good First Issues',
                    value: _formatCount(gfi),
                    accent: const Color(0xFF22D3EE),
                  ),
                ),
                const SizedBox(width: 10),
                Expanded(
                  child: _MetricCard(
                    title: 'Help Wanted',
                    value: _formatCount(hw),
                    accent: const Color(0xFF3FB950),
                  ),
                ),
              ],
            ),
            const SizedBox(height: 12),
            Card(
              child: Padding(
                padding: const EdgeInsets.all(14),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    const Text(
                      'Contribution Statistics · Label Ratio',
                      style: TextStyle(
                        fontWeight: FontWeight.w600,
                        fontSize: 13,
                      ),
                    ),
                    const SizedBox(height: 10),
                    ClipRRect(
                      borderRadius: BorderRadius.circular(8),
                      child: SizedBox(
                        height: 10,
                        child: Row(
                          children: [
                            Expanded(
                              flex: gfiFlex,
                              child: Container(color: const Color(0xFF22D3EE)),
                            ),
                            Expanded(
                              flex: hwFlex,
                              child: Container(color: const Color(0xFF3FB950)),
                            ),
                          ],
                        ),
                      ),
                    ),
                    const SizedBox(height: 8),
                    Row(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: [
                        Text(
                          'good first issue ($gfiFlex%)',
                          style: const TextStyle(
                            color: Color(0xFF22D3EE),
                            fontSize: 11,
                          ),
                        ),
                        Text(
                          'help wanted ($hwFlex%)',
                          style: const TextStyle(
                            color: Color(0xFF3FB950),
                            fontSize: 11,
                          ),
                        ),
                      ],
                    ),
                  ],
                ),
              ),
            ),
          ],
          const SizedBox(height: 16),
          _sectionHeader(
            'Recently updated',
            onTap: () {
              setState(() => _tab = 1);
              _refresh();
            },
          ),
          const SizedBox(height: 8),
          ..._issueContent(),
        ],
      ),
    );
  }

  Widget _explore() {
    return Column(
      children: [
        Padding(
          padding: const EdgeInsets.fromLTRB(16, 8, 16, 0),
          child: Column(
            children: [
              TextField(
                textInputAction: TextInputAction.search,
                onSubmitted: (value) {
                  _search = value.trim();
                  _refresh();
                },
                decoration: InputDecoration(
                  prefixIcon: const Icon(Icons.search),
                  hintText: 'Search issues',
                  suffixIcon: IconButton(
                    tooltip: 'Search',
                    onPressed: () {
                      FocusScope.of(context).unfocus();
                      _refresh();
                    },
                    icon: const Icon(Icons.arrow_forward),
                  ),
                ),
                onChanged: (value) => _search = value,
              ),
              const SizedBox(height: 10),
              Row(
                children: [
                  Expanded(
                    child: DropdownButtonFormField<String>(
                      initialValue: _sort,
                      decoration: const InputDecoration(
                        labelText: 'Sort',
                        contentPadding: EdgeInsets.symmetric(
                          horizontal: 12,
                          vertical: 8,
                        ),
                      ),
                      items: const [
                        DropdownMenuItem(
                          value: 'newest',
                          child: Text('Newest'),
                        ),
                        DropdownMenuItem(
                          value: 'recently_updated',
                          child: Text('Recently updated'),
                        ),
                        DropdownMenuItem(
                          value: 'most_commented',
                          child: Text('Most commented'),
                        ),
                        DropdownMenuItem(
                          value: 'most_reactions',
                          child: Text('Most reactions'),
                        ),
                      ],
                      onChanged: (value) {
                        if (value == null) return;
                        setState(() => _sort = value);
                        _refresh();
                      },
                    ),
                  ),
                  const SizedBox(width: 10),
                  IconButton.filledTonal(
                    tooltip: 'Filter languages',
                    onPressed: _showLanguageFilter,
                    icon: const Icon(Icons.code),
                  ),
                ],
              ),
              const SizedBox(height: 8),
              Align(
                alignment: Alignment.centerLeft,
                child: Wrap(
                  spacing: 8,
                  children: _labels.map((label) {
                    final selected = _selectedLabels.contains(label);
                    return FilterChip(
                      label: Text(label),
                      selected: selected,
                      onSelected: (value) {
                        setState(() {
                          if (value) {
                            _selectedLabels = [..._selectedLabels, label];
                          } else if (_selectedLabels.length > 1) {
                            _selectedLabels = _selectedLabels
                                .where((item) => item != label)
                                .toList();
                          }
                        });
                        _refresh();
                      },
                    );
                  }).toList(),
                ),
              ),
            ],
          ),
        ),
        Expanded(
          child: RefreshIndicator(
            onRefresh: _refresh,
            child: ListView(
              padding: const EdgeInsets.fromLTRB(16, 12, 16, 20),
              children: _issueContent(),
            ),
          ),
        ),
      ],
    );
  }

  Future<void> _showLanguageFilter() async {
    final selected = _languagesFilter.toSet();
    await showDialog<void>(
      context: context,
      builder: (context) => AlertDialog(
        backgroundColor: _surface,
        title: const Text('Filter by language'),
        content: SizedBox(
          width: double.maxFinite,
          child: ListView(
            shrinkWrap: true,
            children: _languages
                .map(
                  (language) => StatefulBuilder(
                    builder: (context, update) => CheckboxListTile(
                      dense: true,
                      contentPadding: EdgeInsets.zero,
                      value: selected.contains(language),
                      title: Text(language),
                      onChanged: (value) {
                        update(() {
                          if (value == true) {
                            selected.add(language);
                          } else {
                            selected.remove(language);
                          }
                        });
                      },
                    ),
                  ),
                )
                .toList(),
          ),
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(context),
            child: const Text('Cancel'),
          ),
          FilledButton(
            onPressed: () {
              Navigator.pop(context);
              _refresh(languages: selected.toList());
            },
            child: const Text('Apply'),
          ),
        ],
      ),
    );
  }

  Widget _saved() {
    if (_savedIssues.isEmpty) {
      return const Center(
        child: Padding(
          padding: EdgeInsets.all(28),
          child: Text(
            'No saved issues yet.\nBookmark an issue to keep it here.',
            textAlign: TextAlign.center,
            style: TextStyle(color: _muted, height: 1.5),
          ),
        ),
      );
    }
    return ListView(
      padding: const EdgeInsets.all(16),
      children: _savedIssues
          .map(
            (issue) => _IssueCard(
              issue: issue,
              saved: true,
              onTap: () => _showIssue(issue),
              onSave: () => _toggleSaved(issue),
            ),
          )
          .toList(),
    );
  }

  Widget _settings() {
    return ListView(
      padding: const EdgeInsets.all(16),
      children: [
        Card(
          child: Padding(
            padding: const EdgeInsets.all(18),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                const Text(
                  'API connection',
                  style: TextStyle(fontWeight: FontWeight.w700, fontSize: 18),
                ),
                const SizedBox(height: 8),
                Text(
                  _apiBaseUrl.isEmpty
                      ? 'Not configured. Set the base URL of your deployed FirstPR backend.'
                      : _apiBaseUrl,
                  style: const TextStyle(color: _muted, height: 1.4),
                ),
                const SizedBox(height: 14),
                FilledButton.icon(
                  onPressed: _showSettings,
                  icon: const Icon(Icons.edit),
                  label: Text(
                    _apiBaseUrl.isEmpty ? 'Set API URL' : 'Change URL',
                  ),
                ),
              ],
            ),
          ),
        ),
        Card(
          child: Padding(
            padding: const EdgeInsets.all(18),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                const Text(
                  'About FirstPR',
                  style: TextStyle(fontWeight: FontWeight.w700, fontSize: 18),
                ),
                const SizedBox(height: 8),
                const Text(
                  'Discover beginner-friendly open-source issues and follow contribution opportunities. Issue data is loaded from your FirstPR API.',
                  style: TextStyle(color: _muted, height: 1.4),
                ),
                const SizedBox(height: 8),
                TextButton.icon(
                  onPressed: () => _openUrl('https://github.com'),
                  icon: const Icon(Icons.open_in_new),
                  label: const Text('GitHub'),
                ),
              ],
            ),
          ),
        ),
      ],
    );
  }

  List<String> _languagesFilter = [];

  List<Widget> _issueContent() {
    if (_loading && _issues.isEmpty) {
      return const [
        Padding(
          padding: EdgeInsets.all(32),
          child: Center(child: CircularProgressIndicator()),
        ),
      ];
    }
    if (_error != null && _issues.isEmpty) {
      return [
        _EmptyMessage(
          icon: Icons.cloud_off,
          text: _error!,
          action: TextButton.icon(
            onPressed: _apiBaseUrl.isEmpty ? _showSettings : _refresh,
            icon: Icon(_apiBaseUrl.isEmpty ? Icons.settings : Icons.refresh),
            label: Text(_apiBaseUrl.isEmpty ? 'Configure API' : 'Try again'),
          ),
        ),
      ];
    }
    if (_issues.isEmpty) {
      return const [
        _EmptyMessage(
          icon: Icons.search_off,
          text: 'No matching issues found. Try another search or filter.',
        ),
      ];
    }
    return _issues
        .map(
          (issue) => _IssueCard(
            issue: issue,
            saved: _isSaved(issue),
            onTap: () => _showIssue(issue),
            onSave: () => _toggleSaved(issue),
          ),
        )
        .toList();
  }

  Widget _sectionHeader(String title, {VoidCallback? onTap}) {
    return Row(
      children: [
        Expanded(
          child: Text(
            title,
            style: const TextStyle(
              color: Color(0xFFE6EDF3),
              fontSize: 18,
              fontWeight: FontWeight.w700,
            ),
          ),
        ),
        if (onTap != null)
          TextButton(onPressed: onTap, child: const Text('See all')),
      ],
    );
  }

  String _formatCount(dynamic count) {
    final value = count is num ? count.toInt() : int.tryParse('$count') ?? 0;
    if (value >= 1000000) return '${(value / 1000000).toStringAsFixed(1)}M';
    if (value >= 1000) return '${(value / 1000).toStringAsFixed(1)}k';
    return '$value';
  }
}

class _IssueCard extends StatelessWidget {
  const _IssueCard({
    required this.issue,
    required this.saved,
    required this.onTap,
    required this.onSave,
  });

  final Issue issue;
  final bool saved;
  final VoidCallback onTap;
  final VoidCallback onSave;

  @override
  Widget build(BuildContext context) {
    return Card(
      margin: const EdgeInsets.only(bottom: 10),
      child: InkWell(
        borderRadius: BorderRadius.circular(14),
        onTap: onTap,
        child: Padding(
          padding: const EdgeInsets.fromLTRB(15, 14, 8, 14),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Expanded(
                    child: Text(
                      issue.title,
                      maxLines: 3,
                      overflow: TextOverflow.ellipsis,
                      style: const TextStyle(
                        color: Color(0xFFE6EDF3),
                        fontWeight: FontWeight.w600,
                        height: 1.35,
                      ),
                    ),
                  ),
                  IconButton(
                    visualDensity: VisualDensity.compact,
                    tooltip: saved ? 'Remove saved issue' : 'Save issue',
                    onPressed: onSave,
                    icon: Icon(
                      saved ? Icons.bookmark : Icons.bookmark_border,
                      color: saved ? const Color(0xFF58A6FF) : _muted,
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 5),
              Text(
                '${issue.repository.fullName}  ·  #${issue.number}',
                style: const TextStyle(color: _muted, fontSize: 12),
              ),
              if (issue.labels.isNotEmpty) ...[
                const SizedBox(height: 10),
                Wrap(
                  spacing: 6,
                  runSpacing: 6,
                  children: issue.labels
                      .take(3)
                      .map((label) => _IssueLabel(label: label))
                      .toList(),
                ),
              ],
              const SizedBox(height: 8),
              Row(
                children: [
                  const Icon(
                    Icons.mode_comment_outlined,
                    size: 14,
                    color: _muted,
                  ),
                  const SizedBox(width: 4),
                  Text(
                    '${issue.comments}',
                    style: const TextStyle(color: _muted, fontSize: 12),
                  ),
                  const SizedBox(width: 12),
                  const Icon(Icons.access_time, size: 14, color: _muted),
                  const SizedBox(width: 4),
                  Text(
                    _relativeDate(issue.updatedAt),
                    style: const TextStyle(color: _muted, fontSize: 12),
                  ),
                ],
              ),
            ],
          ),
        ),
      ),
    );
  }

  String _relativeDate(String value) {
    final date = DateTime.tryParse(value)?.toLocal();
    if (date == null) return 'recently';
    final days = DateTime.now().difference(date).inDays;
    if (days < 1) return 'today';
    if (days == 1) return '1 day ago';
    if (days < 30) return '$days days ago';
    final months = (days / 30).floor();
    if (months == 1) return '1 month ago';
    return '$months months ago';
  }
}

class _IssueLabel extends StatelessWidget {
  const _IssueLabel({required this.label});

  final String label;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 9, vertical: 5),
      decoration: BoxDecoration(
        color: const Color(0xFF1F6FEB).withValues(alpha: 0.18),
        borderRadius: BorderRadius.circular(20),
        border: Border.all(
          color: const Color(0xFF388BFD).withValues(alpha: 0.45),
        ),
      ),
      child: Text(
        label,
        style: const TextStyle(color: Color(0xFF79C0FF), fontSize: 11),
      ),
    );
  }
}

class _MetricCard extends StatelessWidget {
  const _MetricCard({
    required this.title,
    required this.value,
    this.accent = const Color(0xFF22D3EE),
  });

  final String title;
  final String value;
  final Color accent;

  @override
  Widget build(BuildContext context) {
    return Card(
      child: Padding(
        padding: const EdgeInsets.all(14),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Container(
              height: 3,
              width: 28,
              decoration: BoxDecoration(
                color: accent,
                borderRadius: BorderRadius.circular(4),
              ),
            ),
            const SizedBox(height: 8),
            Text(title, style: const TextStyle(color: _muted, fontSize: 12)),
            const SizedBox(height: 4),
            Text(
              value,
              style: const TextStyle(
                fontSize: 22,
                fontWeight: FontWeight.w700,
                color: Color(0xFFE6EDF3),
              ),
            ),
          ],
        ),
      ),
    );
  }
}

class _EmptyMessage extends StatelessWidget {
  const _EmptyMessage({required this.icon, required this.text, this.action});

  final IconData icon;
  final String text;
  final Widget? action;

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 30, horizontal: 18),
      child: Column(
        children: [
          Icon(icon, size: 34, color: _muted),
          const SizedBox(height: 12),
          Text(
            text,
            textAlign: TextAlign.center,
            style: const TextStyle(color: _muted, height: 1.4),
          ),
          ?action,
        ],
      ),
    );
  }
}
