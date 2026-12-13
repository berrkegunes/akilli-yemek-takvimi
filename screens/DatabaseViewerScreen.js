/**
 * SQLite Veritabanı Görüntüleyici Ekranı (screens/DatabaseViewerScreen.js)
 * Sunum veya inceleme sırasında uygulamadaki 7 ilişkisel SQLite tablosunu,
 * şema sütunlarını, kayıt sayılarını ve canlı verileri anlık olarak gösterir.
 */

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
  StyleSheet,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, FONTS, RADIUS, SPACING, SHADOWS } from '../utils/theme';
import { getDatabaseTablesSummary, getTableRows } from '../database/db';

const TABLE_LABELS = {
  users: 'Kullanıcılar',
  user_allergens: 'Alerjenler',
  ingredients: 'Malzemeler',
  meals: 'Yemekler',
  meal_ingredients: 'Yemek-Malzeme',
  meal_plans: '30 Gün Plan',
  shopping_checks: 'Haftalık Alışveriş Tikleri',
  weekly_preferences: 'Haftalık Taze Tercihler',
};

export default function DatabaseViewerScreen() {
  const [summary, setSummary] = useState(null);
  const [selectedTable, setSelectedTable] = useState('users');
  const [tableData, setTableData] = useState(null);
  const [search, setSearch] = useState('');
  const [loadingSummary, setLoadingSummary] = useState(true);
  const [loadingRows, setLoadingRows] = useState(false);

  const loadSummary = useCallback(async () => {
    setLoadingSummary(true);
    try {
      const info = await getDatabaseTablesSummary();
      setSummary(info);
    } finally {
      setLoadingSummary(false);
    }
  }, []);

  const loadRows = useCallback(async (tableName) => {
    setLoadingRows(true);
    try {
      const data = await getTableRows(tableName, 150);
      setTableData(data);
    } finally {
      setLoadingRows(false);
    }
  }, []);

  useEffect(() => {
    loadSummary();
  }, [loadSummary]);

  useEffect(() => {
    setSearch('');
    loadRows(selectedTable);
  }, [selectedTable, loadRows]);

  const handleRefreshAll = async () => {
    await Promise.all([loadSummary(), loadRows(selectedTable)]);
  };

  const totalRecords = useMemo(() => {
    if (!summary?.tables) return 0;
    return summary.tables.reduce((acc, t) => acc + t.rowCount, 0);
  }, [summary]);

  // Tablo içi canlı arama filtresi
  const filteredRows = useMemo(() => {
    if (!tableData?.rows) return [];
    const q = search.trim().toLowerCase();
    if (!q) return tableData.rows;

    return tableData.rows.filter((row) =>
      Object.values(row).some((val) =>
        String(val ?? '').toLowerCase().includes(q)
      )
    );
  }, [tableData, search]);

  const getColWidth = (colName) => {
    if (
      colName === 'id' ||
      colName.endsWith('_id') ||
      colName === 'day_number' ||
      colName === 'week_number' ||
      colName === 'is_active' ||
      colName === 'is_checked'
    ) {
      return 84;
    }
    if (colName === 'name' || colName === 'full_name' || colName === 'email') {
      return 165;
    }
    if (colName === 'allergens' || colName === 'excluded_categories' || colName === 'created_at') {
      return 155;
    }
    return 112;
  };

  if (loadingSummary && !summary) {
    return (
      <SafeAreaView style={styles.center}>
        <ActivityIndicator size="large" color={COLORS.primary} />
        <Text style={styles.loadingText}>SQLite tabloları okunuyor...</Text>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={['bottom']}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Veritabanı Bilgi Kartı */}
        <View style={styles.dbHeaderCard}>
          <View style={styles.dbHeaderTop}>
            <View style={styles.dbTitleWrap}>
              <View style={styles.dbIconBox}>
                <Ionicons name="server" size={20} color={COLORS.textInverse} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.dbName}>{summary?.dbName}</Text>
                <Text style={styles.dbSub}>
                  expo-sqlite • {summary?.tables?.length || 0} tablo • {totalRecords} toplam kayıt
                </Text>
              </View>
            </View>

            <TouchableOpacity onPress={handleRefreshAll} style={styles.refreshBtn}>
              <Ionicons name="refresh" size={16} color={COLORS.textInverse} />
              <Text style={styles.refreshText}>Yenile</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Tablo Seçici Sekmeler */}
        <Text style={styles.sectionLabel}>Tablolar (İncelemek için seçin)</Text>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.tableChipsRow}
        >
          {(summary?.tables || []).map((t) => {
            const active = selectedTable === t.name;
            return (
              <TouchableOpacity
                key={t.name}
                onPress={() => setSelectedTable(t.name)}
                style={[styles.tableChip, active && styles.tableChipActive]}
              >
                <Text style={[styles.tableChipName, active && styles.tableChipTextActive]}>
                  {t.name}
                </Text>
                <View style={[styles.countBadge, active && styles.countBadgeActive]}>
                  <Text style={[styles.countText, active && styles.countTextActive]}>
                    {t.rowCount}
                  </Text>
                </View>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        {/* Seçili Tablo Şeması ve SQL Sorgu Önizlemesi */}
        <View style={styles.schemaCard}>
          <View style={styles.sqlRow}>
            <Ionicons name="code-slash-outline" size={15} color={COLORS.primary} />
            <Text style={styles.sqlText}>
              SELECT * FROM {selectedTable} ORDER BY id DESC LIMIT 150;
            </Text>
          </View>

          <Text style={styles.tableHumanTitle}>
            {TABLE_LABELS[selectedTable] || selectedTable} •{' '}
            {tableData?.totalCount ?? 0} kayıt
          </Text>

          {/* Sütun Tipleri */}
          <View style={styles.colTagsWrap}>
            {(tableData?.columns || []).map((col) => (
              <View key={col.name} style={styles.colTag}>
                <Text style={styles.colTagName}>{col.name}</Text>
                <Text style={styles.colTagType}>
                  {col.pk ? 'PK' : col.type || 'TEXT'}
                </Text>
              </View>
            ))}
          </View>
        </View>

        {/* Tablo İçi Arama */}
        <View style={styles.searchBox}>
          <Ionicons name="search-outline" size={18} color={COLORS.textMuted} />
          <TextInput
            value={search}
            onChangeText={setSearch}
            placeholder={`${selectedTable} içinde ara...`}
            placeholderTextColor={COLORS.textMuted}
            style={styles.searchInput}
          />
          {search.length > 0 ? (
            <TouchableOpacity onPress={() => setSearch('')}>
              <Ionicons name="close-circle" size={18} color={COLORS.textMuted} />
            </TouchableOpacity>
          ) : null}
        </View>

        {/* Yatay Kaydırılabilir Gerçek SQL Veri Tablosu */}
        <View style={styles.gridCard}>
          {loadingRows ? (
            <View style={styles.gridLoading}>
              <ActivityIndicator size="small" color={COLORS.primary} />
              <Text style={styles.loadingText}>Satırlar getiriliyor...</Text>
            </View>
          ) : filteredRows.length === 0 ? (
            <View style={styles.emptyBox}>
              <Ionicons name="file-tray-outline" size={32} color={COLORS.textMuted} />
              <Text style={styles.emptyTitle}>Kayıt bulunamadı</Text>
              <Text style={styles.emptySub}>
                Bu tabloda henüz veri yok veya arama filtresiyle eşleşen satır bulunmadı.
              </Text>
            </View>
          ) : (
            <ScrollView horizontal showsHorizontalScrollIndicator={true}>
              <View>
                {/* Başlık Satırı */}
                <View style={styles.headerRow}>
                  {(tableData?.columns || []).map((col) => (
                    <View
                      key={col.name}
                      style={[styles.headerCell, { width: getColWidth(col.name) }]}
                    >
                      <Text style={styles.headerCellText} numberOfLines={1}>
                        {col.name}
                      </Text>
                    </View>
                  ))}
                </View>

                {/* Veri Satırları */}
                {filteredRows.map((row, rowIndex) => (
                  <View
                    key={row.id ?? rowIndex}
                    style={[
                      styles.dataRow,
                      rowIndex % 2 === 1 && styles.dataRowAlt,
                    ]}
                  >
                    {(tableData?.columns || []).map((col) => {
                      const raw = row[col.name];
                      const displayVal =
                        raw === null || raw === undefined || raw === ''
                          ? '—'
                          : String(raw);

                      return (
                        <View
                          key={col.name}
                          style={[styles.dataCell, { width: getColWidth(col.name) }]}
                        >
                          <Text style={styles.dataCellText} numberOfLines={2}>
                            {displayVal}
                          </Text>
                        </View>
                      );
                    })}
                  </View>
                ))}
              </View>
            </ScrollView>
          )}
        </View>

        {tableData && tableData.totalCount > 150 ? (
          <Text style={styles.limitNote}>
            Performans için en güncel 150 satır gösteriliyor (Toplam: {tableData.totalCount} kayıt).
          </Text>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.background,
  },
  loadingText: {
    marginTop: 8,
    fontSize: 13,
    color: COLORS.textSecondary,
    fontWeight: '600',
  },
  scrollContent: {
    padding: SPACING.lg,
    paddingBottom: SPACING.xxl,
  },
  dbHeaderCard: {
    backgroundColor: COLORS.primaryDark,
    borderRadius: RADIUS.lg,
    padding: SPACING.md,
    marginBottom: SPACING.lg,
    ...SHADOWS.md,
  },
  dbHeaderTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  dbTitleWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    gap: 10,
  },
  dbIconBox: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: 'rgba(255,255,255,0.18)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  dbName: {
    fontFamily: FONTS.extraBold,
    fontSize: 14.5,
    color: COLORS.textInverse,
  },
  dbSub: {
    fontFamily: FONTS.medium,
    fontSize: 11.5,
    color: '#D1FAE5',
    marginTop: 2,
  },
  refreshBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(255,255,255,0.2)',
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: RADIUS.full,
  },
  refreshText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.textInverse,
  },
  sectionLabel: {
    fontSize: 13,
    fontWeight: '800',
    color: COLORS.textSecondary,
    marginBottom: SPACING.sm,
  },
  tableChipsRow: {
    gap: 8,
    paddingBottom: SPACING.md,
  },
  tableChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: RADIUS.full,
  },
  tableChipActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  tableChipName: {
    fontSize: 12.5,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  tableChipTextActive: {
    color: COLORS.textInverse,
  },
  countBadge: {
    backgroundColor: COLORS.surfaceAlt,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: RADIUS.full,
  },
  countBadgeActive: {
    backgroundColor: 'rgba(255,255,255,0.24)',
  },
  countText: {
    fontSize: 11,
    fontWeight: '800',
    color: COLORS.textSecondary,
  },
  countTextActive: {
    color: COLORS.textInverse,
  },
  schemaCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
    padding: SPACING.md,
    marginBottom: SPACING.md,
  },
  sqlRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: COLORS.primaryLight,
    borderRadius: RADIUS.sm,
    paddingHorizontal: 10,
    paddingVertical: 6,
    marginBottom: SPACING.sm,
  },
  sqlText: {
    flex: 1,
    fontSize: 11.5,
    fontWeight: '700',
    color: COLORS.primaryDark,
  },
  tableHumanTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: COLORS.textPrimary,
    marginBottom: 8,
  },
  colTagsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  colTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: COLORS.surfaceAlt,
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  colTagName: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  colTagType: {
    fontSize: 10,
    fontWeight: '700',
    color: COLORS.primary,
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: SPACING.md,
    height: 44,
    gap: 8,
    marginBottom: SPACING.md,
  },
  searchInput: {
    flex: 1,
    fontSize: 13.5,
    color: COLORS.textPrimary,
  },
  gridCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    overflow: 'hidden',
    ...SHADOWS.sm,
  },
  gridLoading: {
    alignItems: 'center',
    paddingVertical: 32,
  },
  emptyBox: {
    alignItems: 'center',
    padding: SPACING.xl,
  },
  emptyTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.textPrimary,
    marginTop: 8,
  },
  emptySub: {
    fontSize: 12.5,
    color: COLORS.textSecondary,
    textAlign: 'center',
    marginTop: 4,
  },
  headerRow: {
    flexDirection: 'row',
    backgroundColor: COLORS.primaryDark,
  },
  headerCell: {
    paddingHorizontal: 10,
    paddingVertical: 10,
    borderRightWidth: 1,
    borderRightColor: 'rgba(255,255,255,0.16)',
  },
  headerCellText: {
    fontSize: 11.5,
    fontWeight: '800',
    color: COLORS.textInverse,
  },
  dataRow: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderBottomColor: COLORS.borderLight,
    backgroundColor: COLORS.surface,
  },
  dataRowAlt: {
    backgroundColor: '#F7FAF8',
  },
  dataCell: {
    paddingHorizontal: 10,
    paddingVertical: 9,
    borderRightWidth: 1,
    borderRightColor: COLORS.borderLight,
    justifyContent: 'center',
  },
  dataCellText: {
    fontSize: 12,
    color: COLORS.textPrimary,
  },
  limitNote: {
    fontSize: 11.5,
    color: COLORS.textMuted,
    textAlign: 'center',
    marginTop: SPACING.sm,
  },
});
