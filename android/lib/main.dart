import 'package:flutter/material.dart';
import 'package:flutter_localizations/flutter_localizations.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:smartattend/l10n/app_localizations.dart';
import 'core/locale_provider.dart' show localeProv, themeModeProv;
import 'core/notification_service.dart';
import 'core/session_poller.dart';
import 'features/auth/auth_provider.dart';
import 'features/auth/login_screen.dart';
import 'features/onboarding/onboarding_screen.dart';
import 'features/scan/scan_screen.dart';
import 'shared/app_shell.dart';

void main() async {
  WidgetsFlutterBinding.ensureInitialized();
  await NotificationService.init();
  runApp(const ProviderScope(child: SmartAttendApp()));
}

class SmartAttendApp extends ConsumerWidget {
  const SmartAttendApp({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    ref.watch(apiInitProvider);
    // Start session poller once logged in
    ref.watch(sessionPollerProvider);

    final locale    = ref.watch(localeProv);
    final themeMode = ref.watch(themeModeProv);

    final router = GoRouter(
      initialLocation: '/',
      redirect: (ctx, state) async {
        final auth = ref.read(authProvider);
        final loggedIn = auth.isLoggedIn;
        final loc = state.matchedLocation;

        // Onboarding check (only before login)
        if (!loggedIn && loc != '/onboarding' && loc != '/login') {
          final onboarded = await isOnboarded();
          if (!onboarded) return '/onboarding';
          return '/login';
        }
        if (!loggedIn && loc == '/') return '/login';
        if (loggedIn && (loc == '/login' || loc == '/onboarding')) return '/';
        return null;
      },
      refreshListenable: _AuthListenable(ref),
      routes: [
        GoRoute(path: '/onboarding', builder: (ctx, st) => const OnboardingScreen()),
        GoRoute(path: '/login',      builder: (ctx, st) => const LoginScreen()),
        GoRoute(path: '/',           builder: (ctx, st) => const AppShell()),
        GoRoute(
          path: '/scan/:sessionId',
          builder: (ctx, state) =>
              ScanScreen(sessionId: state.pathParameters['sessionId']!),
        ),
      ],
    );

    return MaterialApp.router(
      title: 'SmartAttend',
      locale: locale,
      supportedLocales: AppLocalizations.supportedLocales,
      localizationsDelegates: const [
        AppLocalizations.delegate,
        GlobalMaterialLocalizations.delegate,
        GlobalWidgetsLocalizations.delegate,
        GlobalCupertinoLocalizations.delegate,
      ],
      theme: _buildTheme(dark: false),
      darkTheme: _buildTheme(dark: true),
      themeMode: themeMode,
      routerConfig: router,
      debugShowCheckedModeBanner: false,
    );
  }

  static const _navy     = Color(0xFF1B3A5C);
  static const _gold     = Color(0xFFA0825A);
  static const _navySoft = Color(0xFFE8EDF3);
  static const _goldSoft = Color(0xFFF5EDE3);
  static const _darkBg   = Color(0xFF0F1E2E);
  static const _darkCard = Color(0xFF1A2B3C);

  ThemeData _buildTheme({bool dark = false}) {
    final base = dark
        ? ThemeData.dark(useMaterial3: true)
        : ThemeData.light(useMaterial3: true);

    final scheme = dark
        ? ColorScheme.fromSeed(
            seedColor: _navy,
            brightness: Brightness.dark,
          ).copyWith(
            primary: const Color(0xFF7BAEE8),
            onPrimary: _darkBg,
            primaryContainer: const Color(0xFF1A2B4A),
            onPrimaryContainer: const Color(0xFFB8D0F5),
            secondary: const Color(0xFFCBA882),
            onSecondary: _darkBg,
            secondaryContainer: const Color(0xFF3D2E1E),
            surface: _darkCard,
            onSurface: const Color(0xFFF1F5F9),
            surfaceContainerHighest: const Color(0xFF334155),
            outlineVariant: const Color(0xFF334155),
            error: const Color(0xFFDC2626),
          )
        : ColorScheme.fromSeed(
            seedColor: _navy,
            brightness: Brightness.light,
          ).copyWith(
            primary: _navy,
            onPrimary: Colors.white,
            primaryContainer: _navySoft,
            onPrimaryContainer: _navy,
            secondary: _gold,
            onSecondary: Colors.white,
            secondaryContainer: _goldSoft,
            surface: const Color(0xFFF8FAFC),
            onSurface: const Color(0xFF1E293B),
            surfaceContainerHighest: const Color(0xFFEEF2F7),
            outlineVariant: const Color(0xFFE2E8F0),
            error: const Color(0xFFDC2626),
          );

    return base.copyWith(
      colorScheme: scheme,
      textTheme: GoogleFonts.almaraiTextTheme(base.textTheme),
      cardTheme: CardThemeData(
        elevation: 0,
        color: dark ? _darkCard : Colors.white,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(12),
          side: BorderSide(color: scheme.outlineVariant),
        ),
      ),
      appBarTheme: AppBarTheme(
        elevation: 0,
        centerTitle: false,
        backgroundColor: dark ? _darkBg : Colors.white,
        titleTextStyle: GoogleFonts.almarai(
          fontSize: 18,
          fontWeight: FontWeight.bold,
          color: scheme.onSurface,
        ),
      ),
      navigationBarTheme: NavigationBarThemeData(
        indicatorColor: _navySoft,
        iconTheme: WidgetStateProperty.resolveWith((states) {
          if (states.contains(WidgetState.selected)) {
            return IconThemeData(color: _navy);
          }
          return IconThemeData(color: dark ? const Color(0xFF94A3B8) : const Color(0xFF64748B));
        }),
        labelTextStyle: WidgetStateProperty.resolveWith((states) {
          final selected = states.contains(WidgetState.selected);
          return GoogleFonts.almarai(
            fontSize: 11,
            fontWeight: selected ? FontWeight.bold : FontWeight.normal,
            color: selected ? _navy : (dark ? const Color(0xFF94A3B8) : const Color(0xFF64748B)),
          );
        }),
      ),
      filledButtonTheme: FilledButtonThemeData(
        style: FilledButton.styleFrom(
          backgroundColor: _navy,
          foregroundColor: Colors.white,
        ),
      ),
    );
  }
}

class _AuthListenable extends ChangeNotifier {
  _AuthListenable(WidgetRef ref) {
    ref.listenManual(authProvider, (prev, next) => notifyListeners());
  }
}
