import 'package:material_ui/material_ui.dart';

void main() => runApp(const FirstBranchApp());

class FirstBranchApp extends StatefulWidget {
  const FirstBranchApp({super.key});

  @override
  State<FirstBranchApp> createState() => _FirstBranchAppState();
}

class _FirstBranchAppState extends State<FirstBranchApp> {
  bool isDark = false;

  ThemeData buildTheme(Brightness brightness) {
    final dark = brightness == Brightness.dark;
    return ThemeData(
      useMaterial3: true,
      brightness: brightness,
      colorScheme: ColorScheme.fromSeed(
        seedColor: const Color(0xFF246BFD),
        brightness: brightness,
      ),
      scaffoldBackgroundColor:
          dark ? const Color(0xFF101827) : const Color(0xFFF5F7FB),
      cardTheme: CardThemeData(
        color: dark ? const Color(0xFF182234) : Colors.white,
        elevation: 0,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(16),
          side: BorderSide(
            color: dark ? const Color(0xFF2A3850) : const Color(0xFFE7ECF5),
          ),
        ),
      ),
      textTheme: ThemeData(brightness: brightness).textTheme.apply(
            bodyColor:
                dark ? const Color(0xFFEAF0FA) : const Color(0xFF172033),
            displayColor:
                dark ? const Color(0xFFEAF0FA) : const Color(0xFF172033),
          ),
    );
  }

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      debugShowCheckedModeBanner: false,
      title: 'FirstBranch',
      theme: buildTheme(Brightness.light),
      darkTheme: buildTheme(Brightness.dark),
      themeMode: isDark ? ThemeMode.dark : ThemeMode.light,
      home: MainShell(
        isDark: isDark,
        onThemeChanged: () => setState(() => isDark = !isDark),
      ),
    );
  }
}

class NavItem {
  const NavItem(this.label, this.icon);
  final String label;
  final IconData icon;
}

const navItems = [
  NavItem('Dashboard', Icons.dashboard_outlined),
  NavItem('Explore Issues', Icons.explore_outlined),
  NavItem('Repository Explorer', Icons.folder_outlined),
  NavItem('Contribution Guide', Icons.menu_book_outlined),
  NavItem('My Contributions', Icons.volunteer_activism_outlined),
  NavItem('Learning Resources', Icons.school_outlined),
  NavItem('Profile', Icons.person_outline),
];

class MainShell extends StatefulWidget {
  const MainShell({
    super.key,
    required this.isDark,
    required this.onThemeChanged,
  });

  final bool isDark;
  final VoidCallback onThemeChanged;

  @override
  State<MainShell> createState() => _MainShellState();
}

class _MainShellState extends State<MainShell> {
  int selectedIndex = 0;
  final scaffoldKey = GlobalKey<ScaffoldState>();

  void selectItem(int index) {
    setState(() => selectedIndex = index);
    if (scaffoldKey.currentState?.isDrawerOpen ?? false) {
      Navigator.of(context).pop();
    }
  }

  @override
  Widget build(BuildContext context) {
    final isWide = MediaQuery.sizeOf(context).width >= 900;
    final isMobile = MediaQuery.sizeOf(context).width < 600;
    final isCompact = MediaQuery.sizeOf(context).width < 1100;

    return Scaffold(
      key: scaffoldKey,
      drawer: isWide
          ? null
          : Sidebar(selectedIndex: selectedIndex, onSelect: selectItem),
      body: Row(
        children: [
          if (isWide)
            Sidebar(selectedIndex: selectedIndex, onSelect: selectItem),
          Expanded(
            child: Column(
              children: [
                Header(
                  title: navItems[selectedIndex].label,
                  isDark: widget.isDark,
                  showMenu: !isWide,
                  onMenu: () => scaffoldKey.currentState?.openDrawer(),
                  onThemeChanged: widget.onThemeChanged,
                  isMobile: isMobile,
                  isCompact: isCompact,
                ),
                Expanded(child: PageContent(index: selectedIndex)),
              ],
            ),
          ),
        ],
      ),
      bottomNavigationBar: isMobile
          ? BottomNavigationBar(
              currentIndex: selectedIndex > 4 ? 4 : selectedIndex,
              type: BottomNavigationBarType.fixed,
              selectedItemColor: const Color(0xFF246BFD),
              unselectedItemColor: const Color(0xFF8792A5),
              selectedFontSize: 10,
              unselectedFontSize: 10,
              items: const [
                BottomNavigationBarItem(
                  icon: Icon(Icons.dashboard_outlined),
                  label: 'Dashboard',
                ),
                BottomNavigationBarItem(
                  icon: Icon(Icons.explore_outlined),
                  label: 'Issues',
                ),
                BottomNavigationBarItem(
                  icon: Icon(Icons.folder_outlined),
                  label: 'Repos',
                ),
                BottomNavigationBarItem(
                  icon: Icon(Icons.menu_book_outlined),
                  label: 'Guide',
                ),
                BottomNavigationBarItem(
                  icon: Icon(Icons.person_outline),
                  label: 'Profile',
                ),
              ],
              onTap: (index) {
                final indexMap = [0, 1, 2, 3, 6];
                selectItem(indexMap[index]);
              },
            )
          : null,
    );
  }
}

class Sidebar extends StatelessWidget {
  const Sidebar({
    super.key,
    required this.selectedIndex,
    required this.onSelect,
  });

  final int selectedIndex;
  final ValueChanged<int> onSelect;

  @override
  Widget build(BuildContext context) {
    final dark = Theme.of(context).brightness == Brightness.dark;
    return Container(
      width: 252,
      padding: const EdgeInsets.fromLTRB(16, 22, 16, 16),
      decoration: BoxDecoration(
        color: dark ? const Color(0xFF182234) : Colors.white,
        border: Border(
          right: BorderSide(
            color:
                dark ? const Color(0xFF2A3850) : const Color(0xFFE7ECF5),
          ),
        ),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          const Padding(
            padding: EdgeInsets.only(left: 8, bottom: 26),
            child: Row(
              children: [
                SizedBox(
                  width: 38,
                  height: 38,
                  child: DecoratedBox(
                    decoration: BoxDecoration(
                      color: Color(0xFF246BFD),
                      borderRadius: BorderRadius.all(Radius.circular(10)),
                    ),
                    child: Icon(Icons.hub_outlined,
                        color: Colors.white, size: 22),
                  ),
                ),
                SizedBox(width: 10),
                Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      'FirstBranch',
                      style:
                          TextStyle(fontSize: 16, fontWeight: FontWeight.w800),
                    ),
                    Text(
                      'Open Source Guide',
                      style:
                          TextStyle(fontSize: 11, color: Color(0xFF7B879D)),
                    ),
                  ],
                ),
              ],
            ),
          ),
          Expanded(
            child: ListView.separated(
              itemCount: navItems.length,
              separatorBuilder: (context, index) => const SizedBox(height: 4),
              itemBuilder: (context, index) {
                final item = navItems[index];
                final selected = index == selectedIndex;
                return Material(
                  color: selected
                      ? (dark
                          ? const Color(0xFF20365F)
                          : const Color(0xFFEAF1FF))
                      : Colors.transparent,
                  borderRadius: BorderRadius.circular(10),
                  child: InkWell(
                    borderRadius: BorderRadius.circular(10),
                    onTap: () => onSelect(index),
                    child: Padding(
                      padding: const EdgeInsets.symmetric(
                          horizontal: 12, vertical: 11),
                      child: Row(
                        children: [
                          Icon(
                            item.icon,
                            size: 20,
                            color: selected
                                ? const Color(0xFF246BFD)
                                : (dark
                                    ? const Color(0xFFAAB6C8)
                                    : const Color(0xFF667085)),
                          ),
                          const SizedBox(width: 12),
                          Expanded(
                            child: Text(
                              item.label,
                              style: TextStyle(
                                fontSize: 13,
                                fontWeight: selected
                                    ? FontWeight.w700
                                    : FontWeight.w500,
                                color: selected
                                    ? const Color(0xFF246BFD)
                                    : (dark
                                        ? const Color(0xFFD8E0EC)
                                        : const Color(0xFF344054)),
                              ),
                            ),
                          ),
                        ],
                      ),
                    ),
                  ),
                );
              },
            ),
          ),
          Container(
            padding: const EdgeInsets.all(12),
            decoration: BoxDecoration(
              color: dark
                  ? const Color(0xFF101827)
                  : const Color(0xFFF7F9FC),
              borderRadius: BorderRadius.circular(12),
            ),
            child: const Row(
              children: [
                CircleAvatar(
                  radius: 18,
                  backgroundColor: Color(0xFF246BFD),
                  child: Text(
                    'AK',
                    style: TextStyle(
                        color: Colors.white, fontWeight: FontWeight.w700),
                  ),
                ),
                SizedBox(width: 10),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        'Alex Kumar',
                        style: TextStyle(
                            fontSize: 12, fontWeight: FontWeight.w700),
                      ),
                      Text(
                        '@alexk',
                        style:
                            TextStyle(fontSize: 11, color: Color(0xFF7B879D)),
                      ),
                    ],
                  ),
                ),
                Icon(Icons.more_horiz, size: 18),
              ],
            ),
          ),
        ],
      ),
    );
  }
}

class Header extends StatelessWidget {
  const Header({
    super.key,
    required this.title,
    required this.isDark,
    required this.showMenu,
    required this.onMenu,
    required this.onThemeChanged,
    required this.isMobile,
    required this.isCompact,
  });

  final String title;
  final bool isDark;
  final bool showMenu;
  final VoidCallback onMenu;
  final VoidCallback onThemeChanged;
  final bool isMobile;
  final bool isCompact;

  @override
  Widget build(BuildContext context) {
    final dark = Theme.of(context).brightness == Brightness.dark;
    return Container(
      height: 72,
      padding: EdgeInsets.symmetric(horizontal: isMobile ? 12 : 24),
      decoration: BoxDecoration(
        color: dark ? const Color(0xFF182234) : Colors.white,
        border: Border(
          bottom: BorderSide(
            color:
                dark ? const Color(0xFF2A3850) : const Color(0xFFE7ECF5),
          ),
        ),
      ),
      child: Row(
        children: [
          if (showMenu)
            IconButton(
              tooltip: 'Open navigation',
              onPressed: onMenu,
              icon: const Icon(Icons.menu),
            ),
          Flexible(
            child: Text(
              title,
              overflow: TextOverflow.ellipsis,
              style: const TextStyle(fontSize: 18, fontWeight: FontWeight.w800),
            ),
          ),
          const Spacer(),
          if (!isCompact)
            Container(
              width: 260,
              height: 40,
              padding: const EdgeInsets.symmetric(horizontal: 12),
              decoration: BoxDecoration(
                color:
                    dark ? const Color(0xFF101827) : const Color(0xFFF5F7FB),
                borderRadius: BorderRadius.circular(10),
              ),
              child: const Row(
                children: [
                  Icon(Icons.search, size: 19, color: Color(0xFF8792A5)),
                  SizedBox(width: 8),
                  Text(
                    'Search repositories...',
                    style:
                        TextStyle(fontSize: 12, color: Color(0xFF8792A5)),
                  ),
                ],
              ),
            ),
          const SizedBox(width: 8),
          IconButton(
            tooltip: isDark ? 'Use light mode' : 'Use dark mode',
            onPressed: onThemeChanged,
            icon: Icon(isDark
                ? Icons.light_mode_outlined
                : Icons.dark_mode_outlined),
          ),
          if (!isMobile)
            IconButton(
              tooltip: 'Notifications',
              onPressed: () {},
              icon: const Icon(Icons.notifications_none_outlined),
            ),
        ],
      ),
    );
  }
}

class PageContent extends StatelessWidget {
  const PageContent({super.key, required this.index});

  final int index;

  @override
  Widget build(BuildContext context) {
    final isMobile = MediaQuery.sizeOf(context).width < 600;
    return SingleChildScrollView(
      padding: EdgeInsets.fromLTRB(
          isMobile ? 16 : 32, 24, isMobile ? 16 : 32, 32),
      child: Center(
        child: ConstrainedBox(
          constraints: const BoxConstraints(maxWidth: 1180),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                navItems[index].label,
                style: Theme.of(context)
                    .textTheme
                    .headlineSmall
                    ?.copyWith(fontWeight: FontWeight.w800),
              ),
              const SizedBox(height: 6),
              Text(
                index == 0
                    ? 'Welcome back, Alex. Here is your open-source contribution overview.'
                    : 'This section is ready for the ${navItems[index].label.toLowerCase()} experience.',
                style: TextStyle(
                  color: Theme.of(context).brightness == Brightness.dark
                      ? const Color(0xFFAAB6C8)
                      : const Color(0xFF667085),
                ),
              ),
              const SizedBox(height: 24),
              if (index == 0)
                const DashboardPlaceholder()
              else
                const GenericPlaceholder(),
            ],
          ),
        ),
      ),
    );
  }
}

class DashboardPlaceholder extends StatelessWidget {
  const DashboardPlaceholder({super.key});

  @override
  Widget build(BuildContext context) {
    final isMobile = MediaQuery.sizeOf(context).width < 700;
    final cards = [
      ('Open PRs', '12', Icons.merge_type_outlined, const Color(0xFF246BFD)),
      (
        'Repositories',
        '24',
        Icons.folder_copy_outlined,
        const Color(0xFF7C5CFC)
      ),
      ('Issues solved', '38', Icons.task_alt_outlined, const Color(0xFF15A67A)),
      (
        'Current streak',
        '7 days',
        Icons.local_fire_department_outlined,
        const Color(0xFFF59E0B)
      ),
    ];
    return Column(
      children: [
        GridView.builder(
          shrinkWrap: true,
          physics: const NeverScrollableScrollPhysics(),
          gridDelegate: SliverGridDelegateWithFixedCrossAxisCount(
            crossAxisCount: isMobile ? 2 : 4,
            crossAxisSpacing: 14,
            mainAxisSpacing: 14,
            childAspectRatio: isMobile ? 1.25 : 1.55,
          ),
          itemCount: cards.length,
          itemBuilder: (context, index) {
            final card = cards[index];
            return Card(
              child: Padding(
                padding: const EdgeInsets.all(16),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    Container(
                      width: 34,
                      height: 34,
                      decoration: BoxDecoration(
                        color: card.$4.withValues(alpha: 0.12),
                        borderRadius: BorderRadius.circular(8),
                      ),
                      child: Icon(card.$3, size: 18, color: card.$4),
                    ),
                    Text(
                      card.$2,
                      style: const TextStyle(
                          fontSize: 22, fontWeight: FontWeight.w800),
                    ),
                    Text(
                      card.$1,
                      style: const TextStyle(
                          fontSize: 12, color: Color(0xFF7B879D)),
                    ),
                  ],
                ),
              ),
            );
          },
        ),
        const SizedBox(height: 16),
        LayoutBuilder(
          builder: (context, constraints) {
            final stacked = constraints.maxWidth < 800;
            final recent = Card(
              child: Padding(
                padding: const EdgeInsets.all(20),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    const Text(
                      'Recent activity',
                      style:
                          TextStyle(fontSize: 15, fontWeight: FontWeight.w800),
                    ),
                    const SizedBox(height: 18),
                    ...List.generate(4, (index) {
                      return Padding(
                        padding: const EdgeInsets.only(bottom: 14),
                        child: Row(
                          children: [
                            Container(
                              width: 8,
                              height: 8,
                              decoration: const BoxDecoration(
                                color: Color(0xFF246BFD),
                                shape: BoxShape.circle,
                              ),
                            ),
                            const SizedBox(width: 12),
                            Expanded(
                              child: Column(
                                crossAxisAlignment: CrossAxisAlignment.start,
                                children: [
                                  Text(
                                    [
                                      'Opened a pull request',
                                      'Reviewed issue',
                                      'Merged changes',
                                      'Started learning'
                                    ][index],
                                    style: const TextStyle(
                                        fontSize: 12,
                                        fontWeight: FontWeight.w700),
                                  ),
                                  const SizedBox(height: 3),
                                  Text(
                                    '${index + 1}h ago',
                                    style: const TextStyle(
                                        fontSize: 11,
                                        color: Color(0xFF8792A5)),
                                  ),
                                ],
                              ),
                            ),
                          ],
                        ),
                      );
                    }),
                  ],
                ),
              ),
            );
            final progress = Card(
              child: Padding(
                padding: const EdgeInsets.all(20),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    const Text(
                      'Contribution progress',
                      style:
                          TextStyle(fontSize: 15, fontWeight: FontWeight.w800),
                    ),
                    const SizedBox(height: 18),
                    ...['Issue discovery', 'First pull request', 'Code review']
                        .map(
                      (label) => Padding(
                        padding: const EdgeInsets.only(bottom: 16),
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(
                              label,
                              style: const TextStyle(
                                  fontSize: 12, fontWeight: FontWeight.w600),
                            ),
                            const SizedBox(height: 8),
                            const ClipRRect(
                              borderRadius:
                                  BorderRadius.all(Radius.circular(4)),
                              child: LinearProgressIndicator(
                                value: 0.72,
                                minHeight: 7,
                                backgroundColor: Color(0xFFE7ECF5),
                              ),
                            ),
                          ],
                        ),
                      ),
                    ),
                  ],
                ),
              ),
            );
            if (stacked) {
              return Column(
                children: [recent, const SizedBox(height: 16), progress],
              );
            }
            return Row(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Expanded(flex: 3, child: recent),
                const SizedBox(width: 16),
                Expanded(flex: 2, child: progress),
              ],
            );
          },
        ),
      ],
    );
  }
}

class GenericPlaceholder extends StatelessWidget {
  const GenericPlaceholder({super.key});

  @override
  Widget build(BuildContext context) {
    return Card(
      child: const SizedBox(
        height: 280,
        width: double.infinity,
        child: Center(
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              SizedBox(
                width: 56,
                height: 56,
                child: DecoratedBox(
                  decoration: BoxDecoration(
                    color: Color(0x1A246BFD),
                    borderRadius: BorderRadius.all(Radius.circular(14)),
                  ),
                  child: Icon(
                    Icons.construction_outlined,
                    color: Color(0xFF246BFD),
                  ),
                ),
              ),
              SizedBox(height: 14),
              Text(
                'Navigation layout ready',
                style: TextStyle(fontSize: 16, fontWeight: FontWeight.w800),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
