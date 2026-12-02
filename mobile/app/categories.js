import { useCallback, useEffect, useState } from "react";
import { StyleSheet, Text, View, Pressable, ScrollView } from "react-native";
import { useLocalSearchParams, router } from "expo-router";
import Screen from "../src/components/Screen";
import AppCard from "../src/components/AppCard";
import { Loading, Message } from "../src/components/StateView";
import { getApps, getCategories } from "../src/services/api";
import { colors } from "../src/constants/theme";

export default function Categories() {
  const { id, name } = useLocalSearchParams();
  const [apps, setApps] = useState(null);
  const [categories, setCategories] = useState(null);
  const [error, setError] = useState("");

  const loadApps = useCallback(async () => {
    if (!id) return setApps([]);
    setError("");
    try {
      const result = await getApps({ category: id, limit: 50 });
      setApps(result.data);
    } catch {
      setError("Could not load apps in this category.");
    }
  }, [id]);

  const loadCategories = useCallback(async () => {
    setError("");
    try {
      setCategories(await getCategories());
    } catch {
      setError("Could not load categories.");
    }
  }, []);

  useEffect(() => {
    if (id) loadApps();
    else loadCategories();
  }, [id, loadApps, loadCategories]);

  if (!id) {
    return (
      <Screen activeTab="category">
        <ScrollView style={styles.scrollContainer}>
          <View style={styles.content}>
            <View style={styles.header}><Text style={styles.brandName}>Appora</Text></View>
            <Text style={styles.title}>Explore</Text>
            <Text style={styles.sectionTitle}>Content</Text>
            <View style={styles.contentTypes}>
              {[['job', 'Online Jobs', '#2563eb'], ['review', 'App Reviews', '#7c3aed'], ['tip', 'Tech Tips', '#d97706']].map(([type, title, color]) => (
                <Pressable key={type} style={[styles.contentType, { borderLeftColor: color }]} onPress={() => router.push({ pathname: '/content', params: { type } })}>
                  <Text style={styles.contentTypeTitle}>{title}</Text><Text style={styles.contentTypeSubtitle}>Browse published {title.toLowerCase()}</Text>
                </Pressable>
              ))}
            </View>
            <Text style={[styles.sectionTitle, styles.appsHeading]}>App discovery categories</Text>
            {error ? <Message title="Categories unavailable" message={error} onRetry={loadCategories} /> : !categories ? <Loading /> : (
              <View style={styles.categoryList}>
                {categories.map((category, index) => (
                  <Pressable
                    key={category.id}
                    style={styles.categoryItem}
                    onPress={() => router.push({ pathname: "/categories", params: { id: category.id, name: category.name } })}
                  >
                    <View style={[styles.categoryIcon, { backgroundColor: ["#3b82f6", "#8b5cf6", "#f59e0b"][index % 3] }]}>
                      <Text style={styles.categoryIconText}>{category.name.slice(0, 1)}</Text>
                    </View>
                    <Text style={styles.categoryName}>{category.name}</Text>
                  </Pressable>
                ))}
              </View>
            )}
          </View>
        </ScrollView>
      </Screen>
    );
  }

  return (
    <Screen activeTab="category">
      <ScrollView style={styles.scrollContainer}>
        <View style={styles.content}>
          <View style={styles.header}><Text style={styles.brandName}>Appora</Text></View>
          <Text style={styles.title}>{name}</Text>
          {error ? <Message title="Category unavailable" message={error} onRetry={loadApps} /> : !apps ? <Loading /> : apps.length ? (
            apps.map((app) => <AppCard app={app} key={app.id} />)
          ) : (
            <Message title="No apps here yet" message="Check again when new apps are published." />
          )}
        </View>
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  scrollContainer: { flex: 1, backgroundColor: "#ffffff" },
  content: { paddingHorizontal: 16, paddingBottom: 120 },
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginTop: 6, marginBottom: 16 },
  brandName: { fontSize: 28, fontWeight: "800", letterSpacing: -0.5, color: colors.brand },
  title: { fontSize: 24, fontWeight: "800", color: colors.ink, marginBottom: 16 },
  sectionTitle: { fontSize: 18, fontWeight: "700", color: colors.ink, marginBottom: 10 },
  appsHeading: { marginTop: 24 },
  contentTypes: { gap: 10 },
  contentType: { backgroundColor: 'white', borderRadius: 14, borderLeftWidth: 4, padding: 16 },
  contentTypeTitle: { fontSize: 16, fontWeight: '700', color: colors.ink },
  contentTypeSubtitle: { marginTop: 4, color: colors.muted, fontSize: 13 },
  categoryList: { flexDirection: "row", flexWrap: "wrap", gap: 12 },
  categoryItem: { width: "30%", alignItems: "center", gap: 8 },
  categoryIcon: { width: 80, height: 80, borderRadius: 20, alignItems: "center", justifyContent: "center" },
  categoryIconText: { fontSize: 36, fontWeight: "700", color: "white" },
  categoryName: { fontSize: 14, fontWeight: "600", color: colors.ink, textAlign: "center" },
});
