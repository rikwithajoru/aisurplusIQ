import 'package:flutter/material.dart';

const Color kBg       = Color(0xFF0F1117);
const Color kSurface  = Color(0xFF1A1D27);
const Color kSurface2 = Color(0xFF22263A);
const Color kBorder   = Color(0xFF2E3250);
const Color kAccent   = Color(0xFF4ADE80);
const Color kText     = Color(0xFFE2E8F0);
const Color kMuted    = Color(0xFF94A3B8);
const Color kDanger   = Color(0xFFF87171);
const Color kWarn     = Color(0xFFFBBF24);
const Color kSell     = Color(0xFFFB923C);

ThemeData darkTheme = ThemeData(
  brightness: Brightness.dark,
  scaffoldBackgroundColor: kBg,
  colorScheme: const ColorScheme.dark(
    primary: kAccent,
    surface: kSurface,
    error: kDanger,
  ),
  appBarTheme: const AppBarTheme(
    backgroundColor: kSurface,
    foregroundColor: kText,
    elevation: 0,
    titleTextStyle: TextStyle(color: kAccent, fontSize: 18, fontWeight: FontWeight.bold),
  ),
  inputDecorationTheme: InputDecorationTheme(
    filled: true,
    fillColor: kSurface2,
    hintStyle: const TextStyle(color: kMuted),
    border: OutlineInputBorder(borderRadius: BorderRadius.circular(8), borderSide: const BorderSide(color: kBorder)),
    enabledBorder: OutlineInputBorder(borderRadius: BorderRadius.circular(8), borderSide: const BorderSide(color: kBorder)),
    focusedBorder: OutlineInputBorder(borderRadius: BorderRadius.circular(8), borderSide: const BorderSide(color: kAccent)),
  ),
  elevatedButtonTheme: ElevatedButtonThemeData(
    style: ElevatedButton.styleFrom(
      backgroundColor: kAccent,
      foregroundColor: kBg,
      minimumSize: const Size(double.infinity, 48),
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(8)),
      textStyle: const TextStyle(fontWeight: FontWeight.bold, fontSize: 15),
    ),
  ),
  cardTheme: CardThemeData(
    color: kSurface,
    shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10), side: const BorderSide(color: kBorder)),
    elevation: 0,
  ),
  textTheme: const TextTheme(
    bodyMedium: TextStyle(color: kText),
    bodySmall: TextStyle(color: kMuted),
  ),
);
