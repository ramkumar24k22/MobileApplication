import 'package:material_ui/material_ui.dart';

import '../services/github_auth_service.dart';

class ProfilePage extends StatelessWidget {
  const ProfilePage({
    required this.profile,
    required this.onSignOut,
    required this.onOpenUrl,
    super.key,
  });

  final GitHubProfile profile;
  final VoidCallback onSignOut;
  final ValueChanged<String> onOpenUrl;

  @override
  Widget build(BuildContext context) {
    final avatarUri = Uri.tryParse(profile.avatarUrl);
    final avatar =
        avatarUri != null &&
        avatarUri.scheme == 'https' &&
        avatarUri.host == 'avatars.githubusercontent.com';

    return ListView(
      padding: const EdgeInsets.all(16),
      children: [
        Card(
          child: Padding(
            padding: const EdgeInsets.all(22),
            child: Column(
              children: [
                CircleAvatar(
                  radius: 42,
                  backgroundColor: const Color(0xFF30363D),
                  child: avatar
                      ? ClipOval(
                          child: Image.network(
                            profile.avatarUrl,
                            width: 84,
                            height: 84,
                            fit: BoxFit.cover,
                            errorBuilder: (context, error, stackTrace) =>
                                const Icon(Icons.person, size: 44),
                          ),
                        )
                      : const Icon(Icons.person, size: 44),
                ),
                const SizedBox(height: 14),
                Text(
                  profile.name,
                  textAlign: TextAlign.center,
                  style: Theme.of(context).textTheme.titleLarge
                      ?.copyWith(fontWeight: FontWeight.w700),
                ),
                const SizedBox(height: 4),
                Text(
                  '@${profile.login}',
                  style: const TextStyle(color: Color(0xFF8B949E)),
                ),
                if (profile.bio.isNotEmpty) ...[
                  const SizedBox(height: 12),
                  Text(
                    profile.bio,
                    textAlign: TextAlign.center,
                    style: const TextStyle(
                      color: Color(0xFFC9D1D9),
                      height: 1.4,
                    ),
                  ),
                ],
                const SizedBox(height: 16),
                OutlinedButton.icon(
                  onPressed: () => onOpenUrl(profile.htmlUrl),
                  icon: const Icon(Icons.open_in_new),
                  label: const Text('View GitHub profile'),
                ),
              ],
            ),
          ),
        ),
        const SizedBox(height: 12),
        Card(
          child: Padding(
            padding: const EdgeInsets.all(18),
            child: Row(
              children: [
                Expanded(
                  child: _ProfileStat(
                    label: 'Public repositories',
                    value: '${profile.publicRepos}',
                  ),
                ),
                const SizedBox(width: 12),
                Expanded(
                  child: _ProfileStat(
                    label: 'Followers',
                    value: '${profile.followers}',
                  ),
                ),
              ],
            ),
          ),
        ),
        const SizedBox(height: 12),
        Card(
          child: ListTile(
            leading: const Icon(Icons.verified_user_outlined),
            title: const Text('Signed in with GitHub'),
            subtitle: const Text(
              'Only read access to your public profile was requested.',
            ),
            isThreeLine: true,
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
    if (shouldSignOut == true) onSignOut();
  }
}

class _ProfileStat extends StatelessWidget {
  const _ProfileStat({required this.label, required this.value});

  final String label;
  final String value;

  @override
  Widget build(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(
          value,
          style: Theme.of(context).textTheme.headlineSmall
              ?.copyWith(fontWeight: FontWeight.w700),
        ),
        const SizedBox(height: 4),
        Text(
          label,
          style: const TextStyle(color: Color(0xFF8B949E), fontSize: 12),
        ),
      ],
    );
  }
}
