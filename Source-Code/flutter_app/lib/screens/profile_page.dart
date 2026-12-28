import 'dart:convert';

import 'package:material_ui/material_ui.dart';
import 'package:shared_preferences/shared_preferences.dart';

import '../services/github_auth_service.dart';

const _presetSkills = ['Java', 'Python', 'C++', 'HTML', 'CSS', 'JavaScript'];

class ProfilePage extends StatefulWidget {
  const ProfilePage({
    required this.profile,
    required this.onSignOut,
    required this.onOpenUrl,
    this.savedCount = 0,
    super.key,
  });

  final GitHubProfile profile;
  final VoidCallback onSignOut;
  final ValueChanged<String> onOpenUrl;
  final int savedCount;

  @override
  State<ProfilePage> createState() => _ProfilePageState();
}

class _ProfilePageState extends State<ProfilePage> {
  bool _editing = false;
  String _fullName = '';
  String _username = '';
  String _email = '';
  String _college = '';
  String _degree = '';
  String _bio = '';
  String _githubUrl = '';
  List<String> _skills = [];

  final _nameCtrl = TextEditingController();
  final _userCtrl = TextEditingController();
  final _emailCtrl = TextEditingController();
  final _collegeCtrl = TextEditingController();
  final _degreeCtrl = TextEditingController();
  final _bioCtrl = TextEditingController();
  final _urlCtrl = TextEditingController();
  final _skillCtrl = TextEditingController();
  List<String> _draftSkills = [];

  @override
  void initState() {
    super.initState();
    _fullName = widget.profile.name;
    _username = widget.profile.login;
    _bio = widget.profile.bio;
    _githubUrl = widget.profile.htmlUrl;
    _loadLocalProfile();
  }

  @override
  void dispose() {
    _nameCtrl.dispose();
    _userCtrl.dispose();
    _emailCtrl.dispose();
    _collegeCtrl.dispose();
    _degreeCtrl.dispose();
    _bioCtrl.dispose();
    _urlCtrl.dispose();
    _skillCtrl.dispose();
    super.dispose();
  }

  Future<void> _loadLocalProfile() async {
    final prefs = await SharedPreferences.getInstance();
    final raw = prefs.getString('firstpr_student_profile_v1');
    if (raw == null) return;
    try {
      final map = jsonDecode(raw) as Map<String, dynamic>;
      if (!mounted) return;
      setState(() {
        final name = map['name'] as String? ?? '';
        final user = map['githubUsername'] as String? ?? '';
        final url = map['githubUrl'] as String? ?? '';
        final bio = map['bio'] as String? ?? '';
        if (name.isNotEmpty) _fullName = name;
        if (user.isNotEmpty) _username = user;
        _email = map['email'] as String? ?? '';
        _college = map['college'] as String? ?? '';
        _degree = map['degree'] as String? ?? '';
        if (bio.isNotEmpty) _bio = bio;
        if (url.isNotEmpty) _githubUrl = url;
        _skills = (map['skills'] as List?)?.cast<String>() ?? [];
      });
    } catch (_) {}
  }

  void _startEditing() {
    _nameCtrl.text = _fullName;
    _userCtrl.text = _username;
    _emailCtrl.text = _email;
    _collegeCtrl.text = _college;
    _degreeCtrl.text = _degree;
    _bioCtrl.text = _bio;
    _urlCtrl.text = _githubUrl;
    _skillCtrl.clear();
    setState(() {
      _draftSkills = List.of(_skills);
      _editing = true;
    });
  }

  Future<void> _saveChanges() async {
    final cleanUser = _userCtrl.text.trim().replaceFirst(RegExp(r'^@'), '');
    final pendingSkill = _skillCtrl.text.trim();
    if (pendingSkill.isNotEmpty && !_draftSkills.contains(pendingSkill)) {
      _draftSkills.add(pendingSkill);
    }
    final nextUrl = _urlCtrl.text.trim().isNotEmpty
        ? _urlCtrl.text.trim()
        : (cleanUser.isNotEmpty ? 'https://github.com/$cleanUser' : '');

    final prefs = await SharedPreferences.getInstance();
    await prefs.setString(
      'firstpr_student_profile_v1',
      jsonEncode({
        'name': _nameCtrl.text.trim(),
        'githubUsername': cleanUser,
        'email': _emailCtrl.text.trim(),
        'college': _collegeCtrl.text.trim(),
        'degree': _degreeCtrl.text.trim(),
        'bio': _bioCtrl.text.trim(),
        'githubUrl': nextUrl,
        'skills': _draftSkills,
      }),
    );

    if (!mounted) return;
    setState(() {
      _fullName = _nameCtrl.text.trim().isNotEmpty
          ? _nameCtrl.text.trim()
          : widget.profile.name;
      _username = cleanUser.isNotEmpty ? cleanUser : widget.profile.login;
      _email = _emailCtrl.text.trim();
      _college = _collegeCtrl.text.trim();
      _degree = _degreeCtrl.text.trim();
      _bio = _bioCtrl.text.trim();
      _githubUrl = nextUrl.isNotEmpty ? nextUrl : widget.profile.htmlUrl;
      _skills = List.of(_draftSkills);
      _editing = false;
    });
    ScaffoldMessenger.of(context).showSnackBar(
      const SnackBar(content: Text('Profile saved locally')),
    );
  }

  @override
  Widget build(BuildContext context) {
    final avatarUri = Uri.tryParse(widget.profile.avatarUrl);
    final hasAvatar =
        avatarUri != null &&
        avatarUri.scheme == 'https' &&
        avatarUri.host == 'avatars.githubusercontent.com';

    return ListView(
      padding: const EdgeInsets.all(16),
      children: [
        Card(
          child: Padding(
            padding: const EdgeInsets.all(20),
            child: _editing
                ? _buildEditForm()
                : _buildViewCard(context, hasAvatar),
          ),
        ),
        const SizedBox(height: 12),
        Card(
          child: Padding(
            padding: const EdgeInsets.all(16),
            child: Row(
              children: [
                Expanded(
                  child: _ProfileStat(
                    label: 'Public repositories',
                    value: '${widget.profile.publicRepos}',
                    color: const Color(0xFF22D3EE),
                  ),
                ),
                Expanded(
                  child: _ProfileStat(
                    label: 'Saved issues',
                    value: '${widget.savedCount}',
                    color: const Color(0xFF3FB950),
                  ),
                ),
                Expanded(
                  child: _ProfileStat(
                    label: 'Followers',
                    value: '${widget.profile.followers}',
                    color: const Color(0xFF58A6FF),
                  ),
                ),
              ],
            ),
          ),
        ),
        const SizedBox(height: 12),
        const Card(
          child: ListTile(
            leading: Icon(Icons.verified_user_outlined, color: Color(0xFF3FB950)),
            title: Text('Signed in with GitHub'),
            subtitle: Text(
              'Profile edits are saved privately on your device using SharedPreferences.',
            ),
          ),
        ),
        const SizedBox(height: 12),
        OutlinedButton.icon(
          onPressed: () => _confirmSignOut(context),
          icon: const Icon(Icons.logout),
          label: const Text('Sign out'),
        ),
      ],
    );
  }

  Widget _buildViewCard(BuildContext context, bool hasAvatar) {
    return Column(
      children: [
        CircleAvatar(
          radius: 42,
          backgroundColor: const Color(0xFF30363D),
          child: hasAvatar
              ? ClipOval(
                  child: Image.network(
                    widget.profile.avatarUrl,
                    width: 84,
                    height: 84,
                    fit: BoxFit.cover,
                    errorBuilder: (context, error, stackTrace) =>
                        const Icon(Icons.person, size: 44),
                  ),
                )
              : const Icon(Icons.person, size: 44, color: Color(0xFF22D3EE)),
        ),
        const SizedBox(height: 12),
        Text(
          _fullName,
          textAlign: TextAlign.center,
          style: Theme.of(context).textTheme.titleLarge?.copyWith(
            fontWeight: FontWeight.w700,
          ),
        ),
        const SizedBox(height: 4),
        Text(
          '@$_username',
          style: const TextStyle(color: Color(0xFF22D3EE)),
        ),
        if (_college.isNotEmpty || _degree.isNotEmpty) ...[
          const SizedBox(height: 6),
          Text(
            [_degree, _college].where((e) => e.isNotEmpty).join(' · '),
            textAlign: TextAlign.center,
            style: const TextStyle(color: Color(0xFF8B949E), fontSize: 12),
          ),
        ],
        if (_email.isNotEmpty) ...[
          const SizedBox(height: 4),
          Text(
            _email,
            style: const TextStyle(color: Color(0xFF8B949E), fontSize: 12),
          ),
        ],
        if (_bio.isNotEmpty) ...[
          const SizedBox(height: 10),
          Text(
            _bio,
            textAlign: TextAlign.center,
            style: const TextStyle(color: Color(0xFFC9D1D9), height: 1.4),
          ),
        ],
        if (_skills.isNotEmpty) ...[
          const SizedBox(height: 12),
          Wrap(
            spacing: 6,
            runSpacing: 6,
            alignment: WrapAlignment.center,
            children: _skills
                .map(
                  (s) => Chip(
                    label: Text(
                      s,
                      style: const TextStyle(
                        fontSize: 11,
                        color: Color(0xFF22D3EE),
                      ),
                    ),
                    backgroundColor: const Color(0xFF1F6FEB).withValues(alpha: 0.16),
                    side: BorderSide(
                      color: const Color(0xFF22D3EE).withValues(alpha: 0.35),
                    ),
                    visualDensity: VisualDensity.compact,
                  ),
                )
                .toList(),
          ),
        ],
        const SizedBox(height: 16),
        Wrap(
          spacing: 10,
          runSpacing: 8,
          alignment: WrapAlignment.center,
          children: [
            FilledButton.icon(
              onPressed: _startEditing,
              icon: const Icon(Icons.edit, size: 16),
              label: const Text('Edit Profile'),
            ),
            OutlinedButton.icon(
              onPressed: () => widget.onOpenUrl(_githubUrl),
              icon: const Icon(Icons.open_in_new, size: 16),
              label: const Text('View GitHub profile'),
            ),
          ],
        ),
      ],
    );
  }

  Widget _buildEditForm() {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        const Text(
          'Edit Profile',
          style: TextStyle(fontSize: 17, fontWeight: FontWeight.w700),
        ),
        const SizedBox(height: 12),
        TextField(
          controller: _nameCtrl,
          decoration: const InputDecoration(labelText: 'Full Name'),
        ),
        const SizedBox(height: 10),
        TextField(
          controller: _userCtrl,
          decoration: const InputDecoration(labelText: 'GitHub Username'),
        ),
        const SizedBox(height: 10),
        TextField(
          controller: _emailCtrl,
          keyboardType: TextInputType.emailAddress,
          decoration: const InputDecoration(labelText: 'Email Address'),
        ),
        const SizedBox(height: 10),
        TextField(
          controller: _collegeCtrl,
          decoration: const InputDecoration(labelText: 'College Name'),
        ),
        const SizedBox(height: 10),
        TextField(
          controller: _degreeCtrl,
          decoration: const InputDecoration(labelText: 'Degree / Department'),
        ),
        const SizedBox(height: 10),
        TextField(
          controller: _urlCtrl,
          keyboardType: TextInputType.url,
          decoration: const InputDecoration(labelText: 'GitHub Profile URL'),
        ),
        const SizedBox(height: 10),
        TextField(
          controller: _bioCtrl,
          maxLines: 3,
          decoration: const InputDecoration(labelText: 'Short Bio'),
        ),
        const SizedBox(height: 12),
        const Text(
          'Skills',
          style: TextStyle(color: Color(0xFFC9D1D9), fontSize: 12),
        ),
        const SizedBox(height: 6),
        Wrap(
          spacing: 6,
          runSpacing: 6,
          children: _presetSkills.map((skill) {
            final selected = _draftSkills.contains(skill);
            return FilterChip(
              label: Text(skill, style: const TextStyle(fontSize: 12)),
              selected: selected,
              onSelected: (value) {
                setState(() {
                  if (value) {
                    _draftSkills.add(skill);
                  } else {
                    _draftSkills.remove(skill);
                  }
                });
              },
            );
          }).toList(),
        ),
        const SizedBox(height: 8),
        Row(
          children: [
            Expanded(
              child: TextField(
                controller: _skillCtrl,
                decoration: const InputDecoration(hintText: 'Add custom skill'),
              ),
            ),
            const SizedBox(width: 8),
            FilledButton.tonal(
              onPressed: () {
                final s = _skillCtrl.text.trim();
                if (s.isNotEmpty && !_draftSkills.contains(s)) {
                  setState(() => _draftSkills.add(s));
                }
                _skillCtrl.clear();
              },
              child: const Text('Add'),
            ),
          ],
        ),
        const SizedBox(height: 16),
        Row(
          children: [
            Expanded(
              child: OutlinedButton(
                onPressed: () => setState(() => _editing = false),
                child: const Text('Cancel'),
              ),
            ),
            const SizedBox(width: 10),
            Expanded(
              child: FilledButton.icon(
                style: FilledButton.styleFrom(
                  backgroundColor: const Color(0xFF238636),
                  foregroundColor: Colors.white,
                ),
                onPressed: _saveChanges,
                icon: const Icon(Icons.save, size: 16),
                label: const Text('Save Changes'),
              ),
            ),
          ],
        ),
      ],
    );
  }

  Future<void> _confirmSignOut(BuildContext context) async {
    final shouldSignOut = await showDialog<bool>(
      context: context,
      builder: (context) => AlertDialog(
        title: const Text('Sign out?'),
        content: const Text('Your saved issues will remain on this device.'),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(context, false),
            child: const Text('Cancel'),
          ),
          FilledButton(
            onPressed: () => Navigator.pop(context, true),
            child: const Text('Sign out'),
          ),
        ],
      ),
    );
    if (shouldSignOut == true) widget.onSignOut();
  }
}

class _ProfileStat extends StatelessWidget {
  const _ProfileStat({
    required this.label,
    required this.value,
    this.color = const Color(0xFFE6EDF3),
  });

  final String label;
  final String value;
  final Color color;

  @override
  Widget build(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(
          value,
          style: Theme.of(context).textTheme.headlineSmall?.copyWith(
            fontWeight: FontWeight.w700,
            color: color,
          ),
        ),
        const SizedBox(height: 2),
        Text(
          label,
          style: const TextStyle(color: Color(0xFF8B949E), fontSize: 11),
        ),
      ],
    );
  }
}
