import 'package:flutter/services.dart';
import 'package:material_ui/material_ui.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'package:url_launcher/url_launcher.dart';

import '../services/github_auth_service.dart';

class LoginPage extends StatefulWidget {
  const LoginPage({
    required this.authService,
    required this.initialClientId,
    required this.onSignedIn,
    required this.onClientIdSaved,
    this.initialError,
    super.key,
  });

  final GitHubAuthService authService;
  final String initialClientId;
  final String? initialError;
  final Future<void> Function(String accessToken, GitHubProfile profile)
  onSignedIn;
  final ValueChanged<String> onClientIdSaved;

  @override
  State<LoginPage> createState() => _LoginPageState();
}

class _LoginPageState extends State<LoginPage> {
  late final TextEditingController _clientIdController;
  GitHubDeviceAuthorization? _authorization;
  String? _error;
  String _status = 'Waiting for GitHub authorization...';
  bool _polling = false;
  bool _working = false;
  bool _cancelled = false;

  @override
  void initState() {
    super.initState();
    _clientIdController = TextEditingController(text: widget.initialClientId);
    _error = widget.initialError;
  }

  @override
  void dispose() {
    _clientIdController.dispose();
    super.dispose();
  }

  Future<void> _startSignIn() async {
    final clientId = _clientIdController.text.trim();
    if (clientId.isEmpty) {
      setState(() => _error = 'Enter the GitHub OAuth App Client ID first.');
      return;
    }

    setState(() {
      _working = true;
      _error = null;
      _authorization = null;
    });
    try {
      final preferences = await SharedPreferences.getInstance();
      await preferences.setString('github_oauth_client_id', clientId);
      widget.onClientIdSaved(clientId);
      final authorization = await widget.authService.startDeviceAuthorization(
        clientId,
      );
      if (!mounted) return;
      setState(() {
        _authorization = authorization;
        _working = false;
        _polling = true;
        _cancelled = false;
        _status = 'Waiting for GitHub authorization...';
      });
      final opened = await launchUrl(
        authorization.verificationUri,
        mode: LaunchMode.externalApplication,
      );
      if (!opened && mounted) {
        setState(() {
          _error =
              'Open ${authorization.verificationUri} in your browser and enter the code below.';
        });
      }

      final accessToken = await widget.authService.pollForAccessToken(
        clientId: clientId,
        authorization: authorization,
        isCancelled: () => _cancelled,
        onStatus: (status) {
          if (mounted) setState(() => _status = status);
        },
      );
      if (accessToken == null || !mounted) return;

      setState(() {
        _polling = false;
        _working = true;
        _status = 'Loading your GitHub profile...';
      });
      final profile = await widget.authService.fetchProfile(accessToken);
      if (!mounted) return;
      await widget.onSignedIn(accessToken, profile);
    } on GitHubAuthException catch (error) {
      if (mounted) {
        setState(() {
          _error = error.message;
          _polling = false;
          _working = false;
        });
      }
    } on Exception catch (error) {
      if (mounted) {
        setState(() {
          _error = 'GitHub sign-in failed: $error';
          _polling = false;
          _working = false;
        });
      }
    }
  }

  void _cancelSignIn() {
    setState(() {
      _cancelled = true;
      _polling = false;
      _authorization = null;
      _status = 'Sign-in cancelled.';
    });
  }

  Future<void> _openOAuthSettings() async {
    final uri = Uri.parse('https://github.com/settings/developers');
    if (!await launchUrl(uri, mode: LaunchMode.externalApplication) &&
        mounted) {
      setState(() => _error = 'Could not open GitHub Developer settings.');
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: SafeArea(
        child: Center(
          child: SingleChildScrollView(
            padding: const EdgeInsets.all(24),
            child: ConstrainedBox(
              constraints: const BoxConstraints(maxWidth: 440),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  const Icon(
                    Icons.code_rounded,
                    size: 52,
                    color: Color(0xFF58A6FF),
                  ),
                  const SizedBox(height: 18),
                  Text(
                    'Welcome to FirstPR',
                    textAlign: TextAlign.center,
                    style: Theme.of(context).textTheme.headlineSmall
                        ?.copyWith(fontWeight: FontWeight.w700),
                  ),
                  const SizedBox(height: 8),
                  const Text(
                    'Sign in with GitHub to view your profile and find beginner-friendly open-source issues.',
                    textAlign: TextAlign.center,
                    style: TextStyle(color: Color(0xFF8B949E), height: 1.5),
                  ),
                  const SizedBox(height: 24),
                  Card(
                    child: Padding(
                      padding: const EdgeInsets.all(18),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.stretch,
                        children: [
                          TextField(
                            controller: _clientIdController,
                            autocorrect: false,
                            enableSuggestions: false,
                            decoration: const InputDecoration(
                              labelText: 'GitHub OAuth App Client ID',
                              hintText: 'Iv1.abc123...',
                            ),
                          ),
                          const SizedBox(height: 8),
                          TextButton.icon(
                            onPressed: _openOAuthSettings,
                            icon: const Icon(Icons.open_in_new, size: 16),
                            label: const Text(
                              'Create an OAuth App and enable Device Flow',
                            ),
                          ),
                          const SizedBox(height: 10),
                          if (_authorization != null) ...[
                            Container(
                              padding: const EdgeInsets.all(14),
                              decoration: BoxDecoration(
                                color: const Color(0xFF0D1117),
                                border: Border.all(
                                  color: const Color(0xFF30363D),
                                ),
                                borderRadius: BorderRadius.circular(12),
                              ),
                              child: Column(
                                children: [
                                  const Text(
                                    'Enter this code on GitHub',
                                    style: TextStyle(color: Color(0xFF8B949E)),
                                  ),
                                  const SizedBox(height: 8),
                                  SelectableText(
                                    _authorization!.userCode,
                                    style: const TextStyle(
                                      fontSize: 25,
                                      letterSpacing: 3,
                                      fontWeight: FontWeight.w700,
                                    ),
                                  ),
                                  const SizedBox(height: 6),
                                  TextButton.icon(
                                    onPressed: () {
                                      Clipboard.setData(
                                        ClipboardData(
                                          text: _authorization!.userCode,
                                        ),
                                      );
                                      ScaffoldMessenger.of(context)
                                          .showSnackBar(
                                            const SnackBar(
                                              content: Text('Code copied.'),
                                            ),
                                          );
                                    },
                                    icon: const Icon(Icons.copy, size: 16),
                                    label: const Text('Copy code'),
                                  ),
                                  Text(
                                    _status,
                                    textAlign: TextAlign.center,
                                    style: const TextStyle(
                                      color: Color(0xFF8B949E),
                                      fontSize: 12,
                                    ),
                                  ),
                                ],
                              ),
                            ),
                            const SizedBox(height: 12),
                          ],
                          if (_error != null) ...[
                            Text(
                              _error!,
                              style: const TextStyle(
                                color: Color(0xFFF85149),
                                height: 1.4,
                              ),
                            ),
                            const SizedBox(height: 10),
                          ],
                          if (_polling)
                            OutlinedButton(
                              onPressed: _cancelSignIn,
                              child: const Text('Cancel sign-in'),
                            )
                          else
                            FilledButton.icon(
                              onPressed: _working ? null : _startSignIn,
                              icon: _working
                                  ? const SizedBox(
                                      width: 18,
                                      height: 18,
                                      child: CircularProgressIndicator(
                                        strokeWidth: 2,
                                      ),
                                    )
                                  : const Icon(Icons.login),
                              label: Text(
                                _working ? _status : 'Continue with GitHub',
                              ),
                            ),
                        ],
                      ),
                    ),
                  ),
                  const SizedBox(height: 14),
                  const Text(
                    'FirstPR only requests read access to your public GitHub profile. Your sign-in token is stored securely on this device.',
                    textAlign: TextAlign.center,
                    style: TextStyle(
                      color: Color(0xFF8B949E),
                      fontSize: 12,
                      height: 1.5,
                    ),
                  ),
                ],
              ),
            ),
          ),
        ),
      ),
    );
  }
}
