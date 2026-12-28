import 'dart:convert';

import 'package:flutter/services.dart';
import 'package:material_ui/material_ui.dart';
import 'package:shared_preferences/shared_preferences.dart';

class AssistantReply {
  const AssistantReply({
    required this.title,
    required this.summary,
    this.steps = const [],
    this.codeLabel,
    this.codeExample,
    this.tip,
    this.suggestions = const [],
  });

  final String title;
  final String summary;
  final List<String> steps;
  final String? codeLabel;
  final String? codeExample;
  final String? tip;
  final List<String> suggestions;
}

class ChatMessage {
  const ChatMessage({
    required this.id,
    required this.isUser,
    this.text = '',
    this.reply,
  });

  final String id;
  final bool isUser;
  final String text;
  final AssistantReply? reply;

  Map<String, dynamic> toJson() => {
    'id': id,
    'isUser': isUser,
    'text': text,
    if (reply != null)
      'reply': {
        'title': reply!.title,
        'summary': reply!.summary,
        'steps': reply!.steps,
        'codeLabel': reply!.codeLabel,
        'codeExample': reply!.codeExample,
        'tip': reply!.tip,
        'suggestions': reply!.suggestions,
      },
  };

  factory ChatMessage.fromJson(Map<String, dynamic> json) {
    final replyMap = json['reply'] as Map<String, dynamic>?;
    return ChatMessage(
      id: json['id'] as String? ?? '${DateTime.now().microsecondsSinceEpoch}',
      isUser: json['isUser'] as bool? ?? false,
      text: json['text'] as String? ?? '',
      reply: replyMap == null
          ? null
          : AssistantReply(
              title: replyMap['title'] as String? ?? '',
              summary: replyMap['summary'] as String? ?? '',
              steps: (replyMap['steps'] as List?)?.cast<String>() ?? const [],
              codeLabel: replyMap['codeLabel'] as String?,
              codeExample: replyMap['codeExample'] as String?,
              tip: replyMap['tip'] as String?,
              suggestions:
                  (replyMap['suggestions'] as List?)?.cast<String>() ??
                  const [],
            ),
    );
  }
}

const _starterPrompts = [
  'How do I fork a repo?',
  'Explain pull requests',
  'How to write a good commit?',
  'How to claim an issue?',
  'Fix a merge conflict',
  'Explain async/await in JS',
];

AssistantReply _welcomeReply(String username) {
  final clean = username.trim().replaceFirst(RegExp(r'^@'), '');
  return AssistantReply(
    title: clean.isEmpty
        ? "Hi! I'm your FirstPR AI Helper"
        : "Hi @$clean! I'm your FirstPR AI Helper",
    summary:
        'Ask me anything about GitHub, open-source contributions, issues, forks, commits, pull requests, or coding basics.',
    tip: 'Tap a quick suggestion below or type your own question.',
    suggestions: _starterPrompts,
  );
}

AssistantReply _generateReply(String input, String username) {
  final lower = input.trim().toLowerCase();
  final user = username.trim().replaceFirst(RegExp(r'^@'), '');
  final ghUser = user.isEmpty ? '<your-username>' : user;

  if (lower.contains('fork')) {
    return AssistantReply(
      title: 'How to Fork a Repository',
      summary:
          'A fork is your personal copy of someone else\'s GitHub repo so you can edit safely.',
      steps: const [
        'Open the repository on GitHub.',
        'Tap the Fork button in the top-right corner.',
        'Select your account and create the fork.',
        'Clone your fork locally and add the original repo as upstream.',
      ],
      codeLabel: 'Clone your fork',
      codeExample:
          'git clone https://github.com/$ghUser/<repo>.git\ncd <repo>\ngit remote add upstream https://github.com/<owner>/<repo>.git',
      tip: 'Always add "upstream" so you can pull future updates easily.',
      suggestions: const [
        'How to create a branch?',
        'Explain pull requests',
        'How to write a good commit?',
      ],
    );
  }

  if (lower.contains('pull request') || lower.contains('pr')) {
    return const AssistantReply(
      title: 'How Pull Requests (PRs) Work',
      summary:
          'A Pull Request asks maintainers to review your code changes and merge them into the project.',
      steps: [
        'Push your feature branch to your fork.',
        'Open GitHub and tap Compare & pull request.',
        'Summarize your fix and include "Closes #<issue-number>".',
        'Respond politely to review feedback and push updates to the same branch.',
      ],
      codeLabel: 'PR description template',
      codeExample:
          'Closes #42\n\n## Changes\n- Brief explanation of fix\n\n## Testing\n- Verified locally',
      tip: 'Keep PRs small and focused on a single issue.',
      suggestions: [
        'How to claim an issue?',
        'Fix a merge conflict',
        'How do I fork a repo?',
      ],
    );
  }

  if (lower.contains('commit') || lower.contains('stage') || lower.contains('git add')) {
    return const AssistantReply(
      title: 'Staging & Writing Good Commits',
      summary:
          'A commit is a saved snapshot explaining what you changed and why.',
      steps: [
        'Run git status to check edited files.',
        'Review changes with git diff.',
        'Stage only relevant files using git add.',
        'Commit with a clear conventional message (fix:, feat:, docs:).',
      ],
      codeLabel: 'Commit commands',
      codeExample:
          'git status\ngit add <file>\ngit commit -m "fix: resolve button alignment (#42)"',
      tip: 'Avoid committing .env secrets or build output folders.',
      suggestions: [
        'How to push my changes?',
        'Explain pull requests',
        'Fix a merge conflict',
      ],
    );
  }

  if (lower.contains('issue') || lower.contains('claim') || lower.contains('good first')) {
    return const AssistantReply(
      title: 'Finding & Claiming Issues',
      summary:
          'Look for unassigned "good first issue" or "help wanted" tickets on FirstPR.',
      steps: [
        'Filter issues by your preferred programming language.',
        'Confirm no one is already assigned or working on it.',
        'Read README.md and CONTRIBUTING.md first.',
        'Comment politely asking to take it and share your brief plan.',
      ],
      codeLabel: 'Polite comment example',
      codeExample:
          'Hi! I would love to work on this issue.\nI plan to inspect the related file and add a clean fix.\nPlease assign me if it is available.',
      tip: 'Mentioning your plan stands out more than "assign me".',
      suggestions: [
        'How do I fork a repo?',
        'How to create a branch?',
        'Explain pull requests',
      ],
    );
  }

  if (lower.contains('conflict') || lower.contains('merge')) {
    return const AssistantReply(
      title: 'How to Fix a Merge Conflict',
      summary:
          'A conflict happens when two people edit the exact same lines of a file.',
      steps: [
        'Fetch upstream and merge upstream/main into your branch.',
        'Open the conflicted file and look for <<<<<<<, =======, >>>>>>>.',
        'Keep the correct final lines and remove all conflict markers.',
        'Run tests, then git add, commit, and push.',
      ],
      codeLabel: 'Resolve & push',
      codeExample:
          'git fetch upstream\ngit merge upstream/main\ngit add <fixed-file>\ngit commit -m "chore: resolve merge conflict"\ngit push',
      tip: 'Sync regularly with upstream/main to prevent conflicts.',
      suggestions: [
        'How to create a branch?',
        'How to undo mistakes?',
        'Explain pull requests',
      ],
    );
  }

  if (lower.contains('branch') || lower.contains('checkout')) {
    return const AssistantReply(
      title: 'Creating a Feature Branch',
      summary:
          'Work safely in a new branch so main stays clean.',
      steps: [
        'Switch to main and pull latest upstream updates.',
        'Create a new branch named after the issue.',
        'Make all edits on that branch only.',
      ],
      codeLabel: 'Branch commands',
      codeExample:
          'git checkout main\ngit pull upstream main\ngit checkout -b fix/issue-12-short-name',
      tip: 'Use fix/ for bugs, feat/ for features, docs/ for documentation.',
      suggestions: [
        'How to write a good commit?',
        'How to push my changes?',
        'Explain pull requests',
      ],
    );
  }

  if (lower.contains('push')) {
    return const AssistantReply(
      title: 'Pushing Your Branch to GitHub',
      summary:
          'Push uploads your local commits to your GitHub fork.',
      steps: [
        'Verify your changes are committed with git status.',
        'Push your branch using git push -u origin <branch>.',
        'Open GitHub to create a Pull Request.',
      ],
      codeLabel: 'Push command',
      codeExample: 'git push -u origin fix/issue-12-short-name',
      tip: 'Never force-push to main.',
      suggestions: [
        'Explain pull requests',
        'Fix a merge conflict',
        'How to undo mistakes?',
      ],
    );
  }

  if (lower.contains('async') || lower.contains('await') || lower.contains('promise')) {
    return const AssistantReply(
      title: 'async / await in JavaScript',
      summary:
          'async/await lets asynchronous code (like API fetch calls) read top-to-bottom cleanly.',
      steps: [
        'Mark the function with async.',
        'Place await before Promises like fetch() or res.json().',
        'Wrap in try/catch to handle network errors.',
      ],
      codeLabel: 'JavaScript example',
      codeExample:
          'async function getUser(name) {\n  try {\n    const res = await fetch(`https://api.github.com/users/\${name}`);\n    if (!res.ok) throw new Error(`HTTP \${res.status}`);\n    return await res.json();\n  } catch (e) {\n    console.error(e.message);\n  }\n}',
      tip: 'Always check res.ok before trusting the response body.',
      suggestions: [
        'How to claim an issue?',
        'Explain pull requests',
        'How to debug errors?',
      ],
    );
  }

  return AssistantReply(
    title: 'Let\'s break that down step by step',
    summary:
        'Try asking with a keyword like "fork", "branch", "commit", "push", "pull request", "issue", "merge conflict", or "async".',
    steps: const [
      'Read README.md and CONTRIBUTING.md for repo-specific rules.',
      'Reproduce the issue locally and inspect the first error line.',
      'Follow: Issue -> Fork -> Clone -> Branch -> Commit -> Push -> PR.',
    ],
    tip: 'Tap one of the quick topic chips below for a step-by-step example.',
    suggestions: _starterPrompts,
  );
}

Future<void> showAiHelpAssistant(
  BuildContext context, {
  String githubUsername = '',
}) {
  return showModalBottomSheet<void>(
    context: context,
    isScrollControlled: true,
    backgroundColor: const Color(0xFF0D1117),
    shape: const RoundedRectangleBorder(
      borderRadius: BorderRadius.vertical(top: Radius.circular(20)),
    ),
    builder: (context) => _AiAssistantSheet(githubUsername: githubUsername),
  );
}

class _AiAssistantSheet extends StatefulWidget {
  const _AiAssistantSheet({required this.githubUsername});

  final String githubUsername;

  @override
  State<_AiAssistantSheet> createState() => _AiAssistantSheetState();
}

class _AiAssistantSheetState extends State<_AiAssistantSheet> {
  final TextEditingController _input = TextEditingController();
  final ScrollController _scroll = ScrollController();
  List<ChatMessage> _messages = [];
  bool _loaded = false;

  @override
  void initState() {
    super.initState();
    _loadHistory();
  }

  @override
  void dispose() {
    _input.dispose();
    _scroll.dispose();
    super.dispose();
  }

  Future<void> _loadHistory() async {
    final prefs = await SharedPreferences.getInstance();
    final raw = prefs.getStringList('firstpr_ai_chat_v1') ?? [];
    final parsed = <ChatMessage>[];
    for (final entry in raw) {
      try {
        parsed.add(ChatMessage.fromJson(jsonDecode(entry) as Map<String, dynamic>));
      } catch (_) {}
    }
    if (!mounted) return;
    setState(() {
      _messages = parsed.isEmpty
          ? [
              ChatMessage(
                id: 'welcome',
                isUser: false,
                reply: _welcomeReply(widget.githubUsername),
              ),
            ]
          : parsed;
      _loaded = true;
    });
    _scrollToBottom();
  }

  Future<void> _saveHistory() async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.setStringList(
      'firstpr_ai_chat_v1',
      _messages.map((m) => jsonEncode(m.toJson())).toList(),
    );
  }

  void _scrollToBottom() {
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (_scroll.hasClients) {
        _scroll.animateTo(
          _scroll.position.maxScrollExtent,
          duration: const Duration(milliseconds: 220),
          curve: Curves.easeOut,
        );
      }
    });
  }

  Future<void> _send(String rawText) async {
    final text = rawText.trim();
    if (text.isEmpty) return;
    _input.clear();
    final now = DateTime.now().microsecondsSinceEpoch;
    setState(() {
      _messages = [
        ..._messages,
        ChatMessage(id: 'u-$now', isUser: true, text: text),
        ChatMessage(
          id: 'a-$now',
          isUser: false,
          reply: _generateReply(text, widget.githubUsername),
        ),
      ];
    });
    await _saveHistory();
    _scrollToBottom();
  }

  Future<void> _clearChat() async {
    setState(() {
      _messages = [
        ChatMessage(
          id: 'welcome',
          isUser: false,
          reply: _welcomeReply(widget.githubUsername),
        ),
      ];
    });
    await _saveHistory();
  }

  @override
  Widget build(BuildContext context) {
    final viewInsets = MediaQuery.of(context).viewInsets.bottom;
    return SafeArea(
      child: Padding(
        padding: EdgeInsets.only(bottom: viewInsets),
        child: SizedBox(
          height: MediaQuery.of(context).size.height * 0.78,
          child: Column(
            children: [
              // Header
              Container(
                padding: const EdgeInsets.fromLTRB(16, 12, 8, 12),
                decoration: const BoxDecoration(
                  color: Color(0xFF161B22),
                  border: Border(bottom: BorderSide(color: Color(0xFF21262D))),
                  borderRadius: BorderRadius.vertical(top: Radius.circular(20)),
                ),
                child: Row(
                  children: [
                    Container(
                      padding: const EdgeInsets.all(8),
                      decoration: BoxDecoration(
                        color: const Color(0xFF22D3EE).withValues(alpha: 0.16),
                        borderRadius: BorderRadius.circular(10),
                        border: Border.all(
                          color: const Color(0xFF22D3EE).withValues(alpha: 0.4),
                        ),
                      ),
                      child: const Icon(
                        Icons.auto_awesome,
                        color: Color(0xFF22D3EE),
                        size: 18,
                      ),
                    ),
                    const SizedBox(width: 10),
                    const Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            'AI Help Assistant',
                            style: TextStyle(
                              fontWeight: FontWeight.w700,
                              fontSize: 15,
                              color: Color(0xFFE6EDF3),
                            ),
                          ),
                          Text(
                            'GitHub & Coding Guide',
                            style: TextStyle(
                              color: Color(0xFF3FB950),
                              fontSize: 11,
                            ),
                          ),
                        ],
                      ),
                    ),
                    IconButton(
                      tooltip: 'Clear chat',
                      onPressed: _clearChat,
                      icon: const Icon(
                        Icons.delete_outline,
                        color: Color(0xFF8B949E),
                      ),
                    ),
                    IconButton(
                      tooltip: 'Close',
                      onPressed: () => Navigator.pop(context),
                      icon: const Icon(Icons.close, color: Color(0xFF8B949E)),
                    ),
                  ],
                ),
              ),

              // Messages
              Expanded(
                child: !_loaded
                    ? const Center(child: CircularProgressIndicator())
                    : ListView.builder(
                        controller: _scroll,
                        padding: const EdgeInsets.all(14),
                        itemCount: _messages.length,
                        itemBuilder: (context, index) {
                          final msg = _messages[index];
                          if (msg.isUser) {
                            return Align(
                              alignment: Alignment.centerRight,
                              child: Container(
                                margin: const EdgeInsets.only(
                                  bottom: 10,
                                  left: 48,
                                ),
                                padding: const EdgeInsets.symmetric(
                                  horizontal: 13,
                                  vertical: 9,
                                ),
                                decoration: BoxDecoration(
                                  color: const Color(0xFF1F6FEB)
                                      .withValues(alpha: 0.35),
                                  borderRadius: BorderRadius.circular(14),
                                  border: Border.all(
                                    color: const Color(0xFF22D3EE)
                                        .withValues(alpha: 0.35),
                                  ),
                                ),
                                child: Text(
                                  msg.text,
                                  style: const TextStyle(
                                    color: Color(0xFFE6EDF3),
                                    fontSize: 13,
                                  ),
                                ),
                              ),
                            );
                          }

                          final r = msg.reply!;
                          return Container(
                            margin: const EdgeInsets.only(bottom: 12, right: 24),
                            padding: const EdgeInsets.all(13),
                            decoration: BoxDecoration(
                              color: const Color(0xFF161B22),
                              borderRadius: BorderRadius.circular(14),
                              border: Border.all(
                                color: const Color(0xFF30363D),
                              ),
                            ),
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                if (r.title.isNotEmpty) ...[
                                  Text(
                                    r.title,
                                    style: const TextStyle(
                                      fontWeight: FontWeight.w700,
                                      fontSize: 14,
                                      color: Color(0xFFE6EDF3),
                                    ),
                                  ),
                                  const SizedBox(height: 6),
                                ],
                                Text(
                                  r.summary,
                                  style: const TextStyle(
                                    color: Color(0xFFC9D1D9),
                                    fontSize: 12.5,
                                    height: 1.4,
                                  ),
                                ),
                                if (r.steps.isNotEmpty) ...[
                                  const SizedBox(height: 8),
                                  ...r.steps.asMap().entries.map(
                                    (e) => Padding(
                                      padding: const EdgeInsets.only(bottom: 4),
                                      child: Text(
                                        '${e.key + 1}. ${e.value}',
                                        style: const TextStyle(
                                          color: Color(0xFFC9D1D9),
                                          fontSize: 12,
                                          height: 1.35,
                                        ),
                                      ),
                                    ),
                                  ),
                                ],
                                if (r.codeExample != null) ...[
                                  const SizedBox(height: 8),
                                  Container(
                                    width: double.infinity,
                                    decoration: BoxDecoration(
                                      color: const Color(0xFF010409),
                                      borderRadius: BorderRadius.circular(8),
                                      border: Border.all(
                                        color: const Color(0xFF30363D),
                                      ),
                                    ),
                                    child: Column(
                                      crossAxisAlignment:
                                          CrossAxisAlignment.start,
                                      children: [
                                        Padding(
                                          padding: const EdgeInsets.fromLTRB(
                                            10,
                                            6,
                                            6,
                                            2,
                                          ),
                                          child: Row(
                                            children: [
                                              Expanded(
                                                child: Text(
                                                  r.codeLabel ?? 'Example',
                                                  style: const TextStyle(
                                                    color: Color(0xFF8B949E),
                                                    fontSize: 10,
                                                  ),
                                                ),
                                              ),
                                              InkWell(
                                                onTap: () {
                                                  Clipboard.setData(
                                                    ClipboardData(
                                                      text: r.codeExample!,
                                                    ),
                                                  );
                                                  ScaffoldMessenger.of(context)
                                                      .showSnackBar(
                                                        const SnackBar(
                                                          content: Text(
                                                            'Copied to clipboard',
                                                          ),
                                                          duration: Duration(
                                                            seconds: 1,
                                                          ),
                                                        ),
                                                      );
                                                },
                                                child: const Padding(
                                                  padding: EdgeInsets.symmetric(
                                                    horizontal: 6,
                                                    vertical: 2,
                                                  ),
                                                  child: Text(
                                                    'Copy',
                                                    style: TextStyle(
                                                      color: Color(0xFF22D3EE),
                                                      fontSize: 11,
                                                      fontWeight:
                                                          FontWeight.w600,
                                                    ),
                                                  ),
                                                ),
                                              ),
                                            ],
                                          ),
                                        ),
                                        Padding(
                                          padding: const EdgeInsets.fromLTRB(
                                            10,
                                            0,
                                            10,
                                            10,
                                          ),
                                          child: Text(
                                            r.codeExample!,
                                            style: const TextStyle(
                                              fontFamily: 'monospace',
                                              fontSize: 11,
                                              color: Color(0xFFE6EDF3),
                                              height: 1.4,
                                            ),
                                          ),
                                        ),
                                      ],
                                    ),
                                  ),
                                ],
                                if (r.tip != null) ...[
                                  const SizedBox(height: 8),
                                  Container(
                                    padding: const EdgeInsets.all(8),
                                    decoration: BoxDecoration(
                                      color: const Color(0xFF238636)
                                          .withValues(alpha: 0.14),
                                      borderRadius: BorderRadius.circular(8),
                                      border: Border.all(
                                        color: const Color(0xFF2EA043)
                                            .withValues(alpha: 0.35),
                                      ),
                                    ),
                                    child: Text(
                                      'Tip: ${r.tip}',
                                      style: const TextStyle(
                                        color: Color(0xFF3FB950),
                                        fontSize: 11,
                                      ),
                                    ),
                                  ),
                                ],
                                if (r.suggestions.isNotEmpty) ...[
                                  const SizedBox(height: 8),
                                  Wrap(
                                    spacing: 6,
                                    runSpacing: 6,
                                    children: r.suggestions
                                        .map(
                                          (s) => ActionChip(
                                            label: Text(
                                              s,
                                              style: const TextStyle(
                                                fontSize: 10.5,
                                                color: Color(0xFF22D3EE),
                                              ),
                                            ),
                                            backgroundColor: const Color(
                                              0xFF0D1117,
                                            ),
                                            side: BorderSide(
                                              color: const Color(0xFF22D3EE)
                                                  .withValues(alpha: 0.35),
                                            ),
                                            visualDensity:
                                                VisualDensity.compact,
                                            onPressed: () => _send(s),
                                          ),
                                        )
                                        .toList(),
                                  ),
                                ],
                              ],
                            ),
                          );
                        },
                      ),
              ),

              // Input composer
              Container(
                padding: const EdgeInsets.fromLTRB(12, 8, 12, 12),
                decoration: const BoxDecoration(
                  color: Color(0xFF010409),
                  border: Border(top: BorderSide(color: Color(0xFF21262D))),
                ),
                child: Row(
                  children: [
                    Expanded(
                      child: TextField(
                        controller: _input,
                        textInputAction: TextInputAction.send,
                        onSubmitted: _send,
                        decoration: const InputDecoration(
                          hintText: 'Ask about Git, PRs, issues, or coding...',
                          contentPadding: EdgeInsets.symmetric(
                            horizontal: 12,
                            vertical: 10,
                          ),
                        ),
                      ),
                    ),
                    const SizedBox(width: 8),
                    IconButton.filled(
                      tooltip: 'Send',
                      style: IconButton.styleFrom(
                        backgroundColor: const Color(0xFF238636),
                        foregroundColor: Colors.white,
                      ),
                      onPressed: () => _send(_input.text),
                      icon: const Icon(Icons.send),
                    ),
                  ],
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
