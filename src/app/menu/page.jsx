"use client";

import React, { useState } from "react";
import ImageGalleryEditor from "@/components/ImageGalleryEditor";
import CatalogOrderEditor from "@/components/CatalogOrderEditor";
import { nextPosition } from "@/lib/catalog-order";
import { uploadImages } from "@/lib/catalog-images";
import { itemStartingPrice, sizePrice } from "@/lib/offer-pricing";
import { useI18n } from "@/lib/i18n";
import {
  useMenuItems,
  useCategories,
  useSizeOptions,
  useExtrasOptions,
  addMenuItem,
  updateMenuItem,
  deleteMenuItem,
  addCategory,
  updateCategory,
  deleteCategory,
  updateSizeOption,
  addExtrasOption,
  updateExtrasOption,
  deleteExtrasOption,
  useAllergiesOptions,
  addAllergyOption,
  updateAllergyOption,
  deleteAllergyOption,
} from "@/hooks/useMenu";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Switch } from "@/components/ui/switch";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { formatSAR } from "@/lib/utils";
import {
  Plus,
  Pencil,
  Trash2,
  Loader2,
  ImageIcon,
} from "lucide-react";

// ─── Menu Item Form ────────────────────────────────────────

const emptyForm = {
  nameEn: "",
  nameAr: "",
  price: 0,
  category: "",
  descriptionEn: "",
  descriptionAr: "",
  cookingOptions: [],
  availableExtras: [],
  availableSizes: [],
  sizeCalories: {},
  sizePrices: {},
  sizeImages: {},
  calories: "",
  ingredients: [],
  allergies: [],
  inStock: true,
  isFeatured: false,
  featuredRank: 0,
  sortOrder: 0,
};

const emptyCooking = {
  id: "",
  nameEn: "",
  nameAr: "",
  priceAdd: 0,
  isDefault: false,
};

function asIdList(value) {
  if (!Array.isArray(value)) return [];
  return value.filter((v) => typeof v === "string");
}

export default function MenuPage() {
  const { t, locale } = useI18n();
  const { items, loading: itemsLoading } = useMenuItems();
  const { categories, loading: catsLoading } = useCategories();
  const { sizes, loading: sizesLoading } = useSizeOptions();
  const { extras } = useExtrasOptions();
  const { allergies: allergyOptions } = useAllergiesOptions();

  const [activeTab, setActiveTab] = useState("items");
  const [orderTarget, setOrderTarget] = useState("categories");
  const arrange = (target) => { setOrderTarget(target); setActiveTab("ordering"); };

  // Menu item form state
  const [itemDialog, setItemDialog] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [gallery, setGallery] = useState([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  // Category form
  const [catDialog, setCatDialog] = useState(false);
  const [editingCat, setEditingCat] = useState(null);
  const [catForm, setCatForm] = useState({ id: "", nameEn: "", nameAr: "", sortOrder: 0 });

  const [catImages, setCatImages] = useState([]);

  // Extras form
  const [extDialog, setExtDialog] = useState(false);
  const [editingExt, setEditingExt] = useState(null);
  const [extForm, setExtForm] = useState({
    nameEn: "",
    nameAr: "",
    price: 0,
    calories: "",
    allergyIds: [],
  });

  // Allergy catalog form
  const [algDialog, setAlgDialog] = useState(false);
  const [editingAlg, setEditingAlg] = useState(null);
  const [algForm, setAlgForm] = useState({ id: "", nameEn: "", nameAr: "" });

  // Size edit
  const [sizeEditing, setSizeEditing] = useState({});

  // Group items by category
  const grouped = categories.reduce((acc, cat) => {
    acc[cat.id] = items.filter((item) => item.category === cat.id);
    return acc;
  }, {});

  // ─── Menu Item Handlers ──────────────────────────────────

  const openAddItem = () => {
    setEditingItem(null);
    setForm({ ...emptyForm, sortOrder: nextPosition(items) });
    setGallery([]);
    setError("");
    setItemDialog(true);
  };

  const openEditItem = (item) => {
    if (sizesLoading) return;
    setEditingItem(item);
    setForm({
      nameEn: item.nameEn,
      nameAr: item.nameAr,
      price: item.price,
      category: item.category,
      descriptionEn: item.descriptionEn,
      descriptionAr: item.descriptionAr,
      cookingOptions: item.cookingOptions || [],
      availableExtras: item.availableExtras || [],
      availableSizes: item.availableSizes || [],
      sizeCalories: item.sizeCalories || {},
      sizePrices: Object.fromEntries((item.availableSizes || []).map((id) => {
        const price = sizePrice(item, sizes.find((size) => size.id === id) || { id });
        return [id, Number.isFinite(price) ? price : ""];
      })),
      sizeImages: item.sizeImages || {},
      calories: item.calories ?? "",
      ingredients: item.ingredients || [],
      allergies: asIdList(item.allergies),
      inStock: item.inStock !== false,
      isFeatured: item.isFeatured === true,
      featuredRank: Number.isFinite(item.featuredRank) ? item.featuredRank : 0,
      sortOrder: item.sortOrder ?? 0,
    });
    setGallery(item.images?.length ? item.images : item.image ? [item.image] : []);
    setError("");
    setItemDialog(true);
  };


  const addCookingRow = () => {
    setForm({
      ...form,
      cookingOptions: [
        ...form.cookingOptions,
        { ...emptyCooking, id: `cook_${Date.now()}` },
      ],
    });
  };

  const updateCookingRow = (index, field, value) => {
    const updated = [...form.cookingOptions];
    updated[index][field] = value;
    setForm({ ...form, cookingOptions: updated });
  };

  const removeCookingRow = (index) => {
    setForm({
      ...form,
      cookingOptions: form.cookingOptions.filter((_, i) => i !== index),
    });
  };

  const handleSaveItem = async () => {
    setError("");
    if (!form.nameEn.trim()) {
      setError(t.errorNameEnRequired);
      return;
    }
    if (!form.nameAr.trim()) {
      setError(t.errorNameArRequired);
      return;
    }
    if (!form.category) {
      setError(t.errorCategoryRequired);
      return;
    }
    const sized = form.availableSizes.length > 0;
    const validPrice = (value) => typeof value === "number" && Number.isFinite(value) && value > 0 && value <= 100000 && Math.abs(value * 100 - Math.round(value * 100)) < 0.000001;
    const validCalories = (value) => typeof value === "number" && Number.isFinite(value) && value >= 0;
    if (!sized && !validPrice(form.price)) {
      setError(t.errorPriceRequired);
      return;
    }
    if (!sized && !validCalories(form.calories)) {
      setError(t.errorCaloriesRequired);
      return;
    }
    if (form.availableSizes.some((id) => !sizes.some((size) => size.id === id) || !validPrice(form.sizePrices[id]))) {
      setError(t.errorSizePricesRequired);
      return;
    }
    const missingSizeKcal = form.availableSizes.some((id) => !validCalories(form.sizeCalories[id]));
    if (missingSizeKcal) {
      setError(t.errorSizeCaloriesRequired);
      return;
    }
    const currentItem = items.find((item) => item.id === editingItem?.id);
    const cheapest = [...form.availableSizes].sort((a, b) => form.sizePrices[a] - form.sizePrices[b])[0];
    const basePrice = sized ? form.sizePrices[cheapest] : form.price;
    const orderedForm = {
      ...form,
      // Compatibility mirrors for older clients; sizePrices is authoritative.
      price: basePrice,
      calories: sized ? form.sizeCalories[cheapest] : form.calories,
      sizePriceAdd: Object.fromEntries(form.availableSizes.map((id) => [id, Math.round((form.sizePrices[id] - basePrice) * 100) / 100])),
      sortOrder: !editingItem || editingItem.category !== form.category
        ? nextPosition(items.filter((item) => item.category === form.category))
        : currentItem?.sortOrder ?? form.sortOrder,
      featuredRank: form.isFeatured && !editingItem?.isFeatured
        ? nextPosition(items.filter((item) => item.isFeatured === true), "featuredRank")
        : currentItem?.featuredRank ?? form.featuredRank,
    };
    setSaving(true);
    try {
      if (editingItem) {
        await updateMenuItem(
          editingItem.id,
          { ...orderedForm, allergies: asIdList(form.allergies), image: "" },
          gallery,
        );
      } else {
        await addMenuItem(
          { ...orderedForm, allergies: asIdList(form.allergies), image: "", id: "" },
          gallery,
        );
      }
      setItemDialog(false);
    } catch (err) {
      console.error(err);
      setError(t.catalogSaveFailed);
    }
    setSaving(false);
  };

  const handleDeleteItem = async (id) => {
    try {
      await deleteMenuItem(id);
    } catch (err) {
      console.error(err);
    }
  };

  // ─── Category Handlers ───────────────────────────────────

  const openAddCat = () => {
    setEditingCat(null);
    setCatForm({ id: "", nameEn: "", nameAr: "", sortOrder: nextPosition(categories) });
    setCatImages([]);
    setError("");
    setCatDialog(true);
  };

  const openEditCat = (cat) => {
    setEditingCat(cat);
    setCatForm({ id: cat.id, nameEn: cat.nameEn, nameAr: cat.nameAr, sortOrder: cat.sortOrder ?? 0 });
    setCatImages(cat.image ? [cat.image] : []);
    setError("");
    setCatDialog(true);
  };

  const handleSaveCat = async () => {
    if (!catForm.nameEn.trim() || !catForm.nameAr.trim()) {
      setError(t.catalogValidation); return;
    }
    setSaving(true);
    setError("");
    try {
      const images = await uploadImages(catImages, "categories");
      const data = { nameEn: catForm.nameEn.trim(), nameAr: catForm.nameAr.trim(), sortOrder: Number(catForm.sortOrder), image: images[0] || "" };
      if (editingCat) await updateCategory(editingCat.id, data);
      else await addCategory({ ...data, ...(catForm.id.trim() ? { id: catForm.id.trim() } : {}) });
      setCatDialog(false);
    } catch {
      setError(t.catalogSaveFailed);
    } finally { setSaving(false); }
  };

  const handleDeleteCat = async (id) => {
    await deleteCategory(id);
  };

  // ─── Extras Handlers ─────────────────────────────────────

  const openAddExt = () => {
    setEditingExt(null);
    setExtForm({ nameEn: "", nameAr: "", price: 0, calories: "", allergyIds: [] });
    setError("");
    setExtDialog(true);
  };

  const openEditExt = (ext) => {
    setEditingExt(ext);
    setExtForm({
      nameEn: ext.nameEn,
      nameAr: ext.nameAr,
      price: ext.price,
      calories: ext.calories ?? "",
      allergyIds: asIdList(ext.allergyIds),
    });
    setError("");
    setExtDialog(true);
  };

  const handleSaveExt = async () => {
    setError("");
    setSaving(true);
    try {
      const payload = {
        nameEn: extForm.nameEn,
        nameAr: extForm.nameAr,
        price: extForm.price,
        calories:
          extForm.calories === "" || extForm.calories === null
            ? 0
            : Number(extForm.calories),
        allergyIds: asIdList(extForm.allergyIds),
      };
      if (editingExt) {
        await updateExtrasOption(editingExt.id, payload);
      } else {
        await addExtrasOption(payload);
      }
      setExtDialog(false);
    } catch (err) {
      console.error(err);
    }
    setSaving(false);
  };

  // ─── Allergy Catalog Handlers ────────────────────────────

  const openAddAlg = () => {
    setEditingAlg(null);
    setAlgForm({ id: "", nameEn: "", nameAr: "" });
    setAlgDialog(true);
  };

  const openEditAlg = (alg) => {
    setEditingAlg(alg);
    setAlgForm({ id: alg.id, nameEn: alg.nameEn, nameAr: alg.nameAr });
    setAlgDialog(true);
  };

  const handleSaveAlg = async () => {
    setSaving(true);
    try {
      if (editingAlg) {
        await updateAllergyOption(editingAlg.id, {
          nameEn: algForm.nameEn,
          nameAr: algForm.nameAr,
        });
      } else {
        await addAllergyOption({
          id: algForm.id || undefined,
          nameEn: algForm.nameEn,
          nameAr: algForm.nameAr,
        });
      }
      setAlgDialog(false);
    } catch (err) {
      console.error(err);
    }
    setSaving(false);
  };

  const allergyLabel = (id) => {
    const alg = allergyOptions.find((a) => a.id === id);
    if (!alg) return id;
    return locale === "ar" ? alg.nameAr : alg.nameEn;
  };

  // ─── Size Handlers ───────────────────────────────────────

  const handleSaveSize = async (id, data) => {
    if (!data.nameEn.trim() || !data.nameAr.trim() || !Number.isFinite(Number(data.priceAdd)) || Number(data.priceAdd) < 0) {
      setError(t.catalogValidation); return;
    }
    setSaving(true);
    setError("");
    try {
      await updateSizeOption(id, { nameEn: data.nameEn.trim(), nameAr: data.nameAr.trim(), priceAdd: Number(data.priceAdd) });
      setSizeEditing((prev) => { const next = { ...prev }; delete next[id]; return next; });
    } catch { setError(t.catalogSaveFailed); }
    finally { setSaving(false); }
  };

  return (
    <div data-tour-page="menu" className="space-y-6 animate-fade-in">
      <h1 className="text-2xl font-bold">{t.menuTitle}</h1>
      {error && !itemDialog && <p role="alert" className="text-sm text-destructive">{error}</p>}

      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="h-auto flex-wrap justify-start">
          <TabsTrigger data-tour-tab="menu-items" value="items">{t.menuItems}</TabsTrigger>
          <TabsTrigger data-tour-tab="menu-categories" value="categories">{t.categories}</TabsTrigger>
          <TabsTrigger data-tour-tab="menu-ordering" value="ordering">{t.arrangeMenu}</TabsTrigger>
          <TabsTrigger data-tour-tab="menu-sizes" value="sizes">{t.sizeOptions}</TabsTrigger>
          <TabsTrigger data-tour-tab="menu-extras" value="extras">{t.extrasOptions}</TabsTrigger>
          <TabsTrigger data-tour-tab="menu-allergies" value="allergies">{t.allergiesOptions}</TabsTrigger>
        </TabsList>

        {/* ─── Menu Items Tab ────────────────────────────── */}
        <TabsContent data-tour="menu-items" value="items">
          <div className="flex justify-end mb-4">
            <Button data-tour="menu-add" onClick={openAddItem}>
              <Plus className="w-4 h-4" />
              {t.addMenuItem}
            </Button>
          </div>

          {itemsLoading ? (
            <div className="flex justify-center py-12">
              <Loader2 className="w-8 h-8 animate-spin text-primary" />
            </div>
          ) : (
            <div className="space-y-6">
              {categories.map((cat) => (
                <Card key={cat.id}>
                  <CardHeader className="flex-col items-start justify-between gap-3 sm:flex-row sm:items-center">
                    <CardTitle>{locale === "ar" ? cat.nameAr : cat.nameEn}</CardTitle>
                    <Button variant="outline" size="sm" onClick={() => arrange(`category:${cat.id}`)}>{t.arrangeProducts}</Button>
                  </CardHeader>
                  <CardContent>
                    {(grouped[cat.id] || []).length === 0 ? (
                      <p className="text-muted-foreground text-sm text-center py-4">
                        {t.noData}
                      </p>
                    ) : (
                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                        {(grouped[cat.id] || []).map((item) => (
                          <div
                            key={item.id}
                            className="border rounded-lg overflow-hidden group">
                            {item.image ? (
                              <div className="h-32 bg-muted relative">
                                <img
                                  src={item.image}
                                  alt={item.nameEn}
                                  className="w-full h-full object-cover"
                                />
                              </div>
                            ) : (
                              <div className="h-32 bg-muted flex items-center justify-center">
                                <ImageIcon className="w-8 h-8 text-muted-foreground" />
                              </div>
                            )}
                            <div className="p-3 space-y-1">
                              <div className="flex items-center justify-between gap-2 text-xs">
                                <span>{item.inStock === false ? t.outOfStock : t.inStock}{item.isFeatured ? ` · ${t.featured}` : ""}</span>
                                <Switch
                                  checked={item.inStock !== false}
                                  disabled={saving}
                                  aria-label={`${t.inStock}: ${locale === "ar" ? item.nameAr : item.nameEn}`}
                                  onCheckedChange={async (inStock) => {
                                    setSaving(true);
                                    setError("");
                                    try { await updateMenuItem(item.id, { inStock }); }
                                    catch { setError(t.stockUpdateFailed); }
                                    finally { setSaving(false); }
                                  }}
                                />
                              </div>
                              <h4 className="font-medium text-sm">
                                {locale === "ar" ? item.nameAr : item.nameEn}
                              </h4>
                              <p className="text-xs text-muted-foreground line-clamp-2">
                                {locale === "ar"
                                  ? item.descriptionAr
                                  : item.descriptionEn}
                              </p>
                              <div className="flex items-center justify-between pt-1">
                                <span className="font-bold text-primary">
                                  {item.availableSizes?.length > 0 ? `${t.from} ` : ""}{formatSAR(itemStartingPrice(item, sizes) ?? 0)}
                                </span>
                                <div className="flex gap-1">
                                  <Button
                                    variant="ghost"
                                    size="icon"
                                    className="h-7 w-7"
                                    disabled={sizesLoading}
                                    onClick={() => openEditItem(item)}>
                                    <Pencil className="w-3.5 h-3.5" />
                                  </Button>
                                  <AlertDialog>
                                    <AlertDialogTrigger asChild>
                                      <Button
                                        variant="ghost"
                                        size="icon"
                                        className="h-7 w-7 text-destructive">
                                        <Trash2 className="w-3.5 h-3.5" />
                                      </Button>
                                    </AlertDialogTrigger>
                                    <AlertDialogContent>
                                      <AlertDialogHeader>
                                        <AlertDialogTitle>
                                          {t.delete}
                                        </AlertDialogTitle>
                                        <AlertDialogDescription>
                                          {t.confirmDeleteItem}
                                        </AlertDialogDescription>
                                      </AlertDialogHeader>
                                      <AlertDialogFooter>
                                        <AlertDialogCancel>
                                          {t.cancel}
                                        </AlertDialogCancel>
                                        <AlertDialogAction
                                          onClick={() =>
                                            handleDeleteItem(item.id)
                                          }
                                          className="bg-destructive text-destructive-foreground">
                                          {t.delete}
                                        </AlertDialogAction>
                                      </AlertDialogFooter>
                                    </AlertDialogContent>
                                  </AlertDialog>
                                </div>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>

        {/* ─── Categories Tab ────────────────────────────── */}
        <TabsContent data-tour="menu-categories" value="categories">
          <div className="flex justify-end gap-2 mb-4">
            <Button variant="outline" onClick={() => arrange("categories")}>{t.arrangeCategories}</Button>
            <Button onClick={openAddCat}>
              <Plus className="w-4 h-4" />
              {t.addCategory}
            </Button>
          </div>
          <Card>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>ID</TableHead>
                    <TableHead>{t.nameEn}</TableHead>
                    <TableHead>{t.nameAr}</TableHead>
                    <TableHead className="w-24">{t.actions}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {categories.map((cat) => (
                    <TableRow key={cat.id}>
                      <TableCell className="font-mono text-sm">
                        {cat.id}
                      </TableCell>
                      <TableCell>{cat.nameEn}</TableCell>
                      <TableCell>{cat.nameAr}</TableCell>
                      <TableCell>
                        <div className="flex gap-1">
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-7 w-7"
                            onClick={() => openEditCat(cat)}>
                            <Pencil className="w-3.5 h-3.5" />
                          </Button>
                          <AlertDialog>
                            <AlertDialogTrigger asChild>
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-7 w-7 text-destructive">
                                <Trash2 className="w-3.5 h-3.5" />
                              </Button>
                            </AlertDialogTrigger>
                            <AlertDialogContent>
                              <AlertDialogHeader>
                                <AlertDialogTitle>
                                  {t.deleteCategory}
                                </AlertDialogTitle>
                                <AlertDialogDescription>
                                  {t.confirmDeleteCategory}
                                </AlertDialogDescription>
                              </AlertDialogHeader>
                              <AlertDialogFooter>
                                <AlertDialogCancel>
                                  {t.cancel}
                                </AlertDialogCancel>
                                <AlertDialogAction
                                  onClick={() => handleDeleteCat(cat.id)}
                                  className="bg-destructive text-destructive-foreground">
                                  {t.delete}
                                </AlertDialogAction>
                              </AlertDialogFooter>
                            </AlertDialogContent>
                          </AlertDialog>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        {/* ─── Size Options Tab ──────────────────────────── */}
        <TabsContent data-tour="menu-sizes" value="sizes">
          <Card>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>ID</TableHead>
                    <TableHead>{t.nameEn}</TableHead>
                    <TableHead>{t.nameAr}</TableHead>
                    <TableHead>{t.priceAdd} (SAR)</TableHead>
                    <TableHead className="w-24">{t.actions}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {sizes.map((size) => (
                    <TableRow key={size.id}>
                      <TableCell className="font-mono text-sm">
                        {size.id}
                      </TableCell>
                      <TableCell>{sizeEditing[size.id] ? <Input aria-label={t.nameEn} value={sizeEditing[size.id].nameEn} onChange={(e) => setSizeEditing({ ...sizeEditing, [size.id]: { ...sizeEditing[size.id], nameEn: e.target.value } })} dir="ltr" /> : size.nameEn}</TableCell>
                      <TableCell>{sizeEditing[size.id] ? <Input aria-label={t.nameAr} value={sizeEditing[size.id].nameAr} onChange={(e) => setSizeEditing({ ...sizeEditing, [size.id]: { ...sizeEditing[size.id], nameAr: e.target.value } })} dir="rtl" /> : size.nameAr}</TableCell>
                      <TableCell>
                        {sizeEditing[size.id] !== undefined ? (
                          <Input
                            type="number"
                            value={sizeEditing[size.id].priceAdd}
                            onChange={(e) =>
                              setSizeEditing({
                                ...sizeEditing,
                                [size.id]: { ...sizeEditing[size.id], priceAdd: e.target.value },
                              })
                            }
                            className="w-24"
                            dir="ltr"
                          />
                        ) : (
                          <span>{size.priceAdd}</span>
                        )}
                      </TableCell>
                      <TableCell>
                        {sizeEditing[size.id] !== undefined ? (
                          <div className="flex gap-1">
                            <Button
                              size="sm"
                              onClick={() =>
                                handleSaveSize(size.id, sizeEditing[size.id])
                              } disabled={saving}>
                              {t.save}
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() =>
                                setSizeEditing((prev) => {
                                  const next = { ...prev };
                                  delete next[size.id];
                                  return next;
                                })
                              }>
                              {t.cancel}
                            </Button>
                          </div>
                        ) : (
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-7 w-7"
                            onClick={() =>
                              setSizeEditing({
                                ...sizeEditing,
                                [size.id]: { nameEn: size.nameEn, nameAr: size.nameAr, priceAdd: size.priceAdd },
                              })
                            }>
                            <Pencil className="w-3.5 h-3.5" />
                          </Button>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        {/* ─── Extras Options Tab ────────────────────────── */}
        <TabsContent data-tour="menu-extras" value="extras">
          <div className="flex justify-end mb-4">
            <Button onClick={openAddExt}>
              <Plus className="w-4 h-4" />
              {t.addExtra}
            </Button>
          </div>
          <Card>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>{t.nameEn}</TableHead>
                    <TableHead>{t.nameAr}</TableHead>
                    <TableHead>{t.price} (SAR)</TableHead>
                    <TableHead>{t.calories}</TableHead>
                    <TableHead>{t.triggeredAllergies}</TableHead>
                    <TableHead className="w-24">{t.actions}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {extras.map((ext) => (
                    <TableRow key={ext.id}>
                      <TableCell>{ext.nameEn}</TableCell>
                      <TableCell>{ext.nameAr}</TableCell>
                      <TableCell>{ext.price}</TableCell>
                      <TableCell>{ext.calories ?? "—"}</TableCell>
                      <TableCell className="text-sm text-muted-foreground">
                        {asIdList(ext.allergyIds).length
                          ? asIdList(ext.allergyIds).map(allergyLabel).join(", ")
                          : "—"}
                      </TableCell>
                      <TableCell>
                        <div className="flex gap-1">
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-7 w-7"
                            onClick={() => openEditExt(ext)}>
                            <Pencil className="w-3.5 h-3.5" />
                          </Button>
                          <AlertDialog>
                            <AlertDialogTrigger asChild>
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-7 w-7 text-destructive">
                                <Trash2 className="w-3.5 h-3.5" />
                              </Button>
                            </AlertDialogTrigger>
                            <AlertDialogContent>
                              <AlertDialogHeader>
                                <AlertDialogTitle>
                                  {t.deleteExtra}
                                </AlertDialogTitle>
                                <AlertDialogDescription>
                                  {t.confirmDeleteExtra}
                                </AlertDialogDescription>
                              </AlertDialogHeader>
                              <AlertDialogFooter>
                                <AlertDialogCancel>
                                  {t.cancel}
                                </AlertDialogCancel>
                                <AlertDialogAction
                                  onClick={() => deleteExtrasOption(ext.id)}
                                  className="bg-destructive text-destructive-foreground">
                                  {t.delete}
                                </AlertDialogAction>
                              </AlertDialogFooter>
                            </AlertDialogContent>
                          </AlertDialog>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        {/* ─── Allergies Catalog Tab ─────────────────────── */}
        <TabsContent data-tour="menu-allergies" value="allergies">
          <div className="flex justify-end mb-4">
            <Button onClick={openAddAlg}>
              <Plus className="w-4 h-4" />
              {t.addAllergy}
            </Button>
          </div>
          <Card>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>ID</TableHead>
                    <TableHead>{t.nameEn}</TableHead>
                    <TableHead>{t.nameAr}</TableHead>
                    <TableHead className="w-24">{t.actions}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {allergyOptions.map((alg) => (
                    <TableRow key={alg.id}>
                      <TableCell className="font-mono text-sm">
                        {alg.id}
                      </TableCell>
                      <TableCell>{alg.nameEn}</TableCell>
                      <TableCell>{alg.nameAr}</TableCell>
                      <TableCell>
                        <div className="flex gap-1">
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-7 w-7"
                            onClick={() => openEditAlg(alg)}>
                            <Pencil className="w-3.5 h-3.5" />
                          </Button>
                          <AlertDialog>
                            <AlertDialogTrigger asChild>
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-7 w-7 text-destructive">
                                <Trash2 className="w-3.5 h-3.5" />
                              </Button>
                            </AlertDialogTrigger>
                            <AlertDialogContent>
                              <AlertDialogHeader>
                                <AlertDialogTitle>
                                  {t.deleteAllergy}
                                </AlertDialogTitle>
                                <AlertDialogDescription>
                                  {t.confirmDeleteAllergy}
                                </AlertDialogDescription>
                              </AlertDialogHeader>
                              <AlertDialogFooter>
                                <AlertDialogCancel>
                                  {t.cancel}
                                </AlertDialogCancel>
                                <AlertDialogAction
                                  onClick={() => deleteAllergyOption(alg.id)}
                                  className="bg-destructive text-destructive-foreground">
                                  {t.delete}
                                </AlertDialogAction>
                              </AlertDialogFooter>
                            </AlertDialogContent>
                          </AlertDialog>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>
        <TabsContent data-tour="menu-ordering" value="ordering" forceMount className={activeTab === "ordering" ? "" : "hidden"}>
          <CatalogOrderEditor categories={categories} items={items} target={orderTarget} onTargetChange={setOrderTarget} loading={itemsLoading || catsLoading} />
        </TabsContent>
      </Tabs>

      {/* ─── Menu Item Dialog ──────────────────────────────── */}
      <Dialog open={itemDialog} onOpenChange={setItemDialog}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>
              {editingItem ? t.editMenuItem : t.addMenuItem}
            </DialogTitle>
          </DialogHeader>
          {error && (
            <div className="text-destructive text-sm bg-destructive/10 p-2 rounded">
              {error}
            </div>
          )}
          <div className="space-y-4 sm:max-h-[60dvh] sm:overflow-y-auto pe-2">
            <div className="flex flex-wrap items-center gap-5 rounded-lg border p-3">
              <label className="flex items-center gap-2 text-sm">
                <Switch checked={form.inStock} onCheckedChange={(inStock) => setForm({ ...form, inStock })} />
                {t.inStock}
              </label>
              <label className="flex items-center gap-2 text-sm">
                <Switch checked={form.isFeatured} onCheckedChange={(isFeatured) => setForm({ ...form, isFeatured })} />
                {t.featured}
              </label>
              {form.isFeatured && <p className="text-xs text-muted-foreground">{t.featuredOrderHelp}</p>}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>{t.nameEn}</Label>
                <Input
                  required
                  value={form.nameEn}
                  onChange={(e) => setForm({ ...form, nameEn: e.target.value })}
                  dir="ltr"
                />
              </div>
              <div className="space-y-2">
                <Label>{t.nameAr}</Label>
                <Input
                  required
                  value={form.nameAr}
                  onChange={(e) => setForm({ ...form, nameAr: e.target.value })}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {form.availableSizes.length === 0 && <div className="space-y-2">
                <Label>{t.price}</Label>
                <Input
                  required
                  type="number"
                  min="0.01"
                  step="0.01"
                  value={form.price}
                  onChange={(e) =>
                    setForm({ ...form, price: Number(e.target.value) })
                  }
                  dir="ltr"
                />
              </div>}
              <div className="space-y-2">
                <Label>{t.category}</Label>
                <Select
                  value={form.category}
                  onValueChange={(val) => setForm({ ...form, category: val })}>
                  <SelectTrigger>
                    <SelectValue placeholder={t.category} />
                  </SelectTrigger>
                  <SelectContent>
                    {categories.map((cat) => (
                      <SelectItem key={cat.id} value={cat.id}>
                        {locale === "ar" ? cat.nameAr : cat.nameEn}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>{t.descriptionEn}</Label>
                <Textarea
                  value={form.descriptionEn}
                  onChange={(e) =>
                    setForm({ ...form, descriptionEn: e.target.value })
                  }
                  dir="ltr"
                  rows={3}
                />
              </div>
              <div className="space-y-2">
                <Label>{t.descriptionAr}</Label>
                <Textarea
                  value={form.descriptionAr}
                  onChange={(e) =>
                    setForm({ ...form, descriptionAr: e.target.value })
                  }
                  rows={3}
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label>{t.images}</Label>
              <ImageGalleryEditor images={gallery} onChange={setGallery} disabled={saving} />
            </div>

            {/* Base Calories */}
            {form.availableSizes.length === 0 && <div className="space-y-2">
              <Label>{t.calories}</Label>
              <Input
                required
                type="number"
                min="0"
                value={form.calories}
                onChange={(e) => setForm({ ...form, calories: e.target.value === "" ? "" : Number(e.target.value) })}
                dir="ltr"
                placeholder="e.g. 450"
              />
            </div>}

            {/* Available Sizes */}
            <div className="space-y-3">
              <Label>{t.availableSizes}</Label>
              <p className="text-xs text-muted-foreground">{t.sizePricingHelp}</p>
              {sizes.length === 0 ? (
                <p className="text-xs text-muted-foreground">{t.noSizeOptions}</p>
              ) : (
                <div className="space-y-2 p-3 rounded-lg border bg-muted/30">
                  {sizes.map((sz) => {
                    const checked = (form.availableSizes ?? []).includes(sz.id);
                    return (
                      <div key={sz.id} className="space-y-3 rounded-lg border p-3">
                        <label className="flex items-center gap-2 cursor-pointer flex-1">
                          <input
                            type="checkbox"
                            className="rounded"
                            checked={checked}
                            onChange={(e) => {
                              const current = form.availableSizes ?? [];
                              const updated = e.target.checked
                                ? [...current, sz.id]
                                : current.filter((id) => id !== sz.id);
                              // Remove kcal entry if unchecked
                              const updatedKcal = { ...form.sizeCalories };
                              const updatedPrices = { ...form.sizePrices };
                              const updatedImages = { ...form.sizeImages };
                              if (!e.target.checked) {
                                delete updatedKcal[sz.id];
                                delete updatedPrices[sz.id];
                                delete updatedImages[sz.id];
                              } else {
                                updatedPrices[sz.id] = "";
                                updatedKcal[sz.id] = "";
                              }
                              setForm({
                                ...form,
                                availableSizes: updated,
                                sizeCalories: updatedKcal,
                                sizePrices: updatedPrices,
                                sizeImages: updatedImages,
                              });
                            }}
                          />
                          <span className="text-sm">
                            {locale === "ar" ? sz.nameAr : sz.nameEn}
                          </span>
                        </label>
                        {checked && (
                          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                            <label className="space-y-1 text-xs">
                              <span>{t.sizePrice}</span>
                            <Input
                              type="number"
                              min="0.01"
                              step="0.01"
                              dir="ltr"
                              value={form.sizePrices?.[sz.id] ?? ""}
                              onChange={(e) =>
                                setForm({
                                  ...form,
                                  sizePrices: {
                                    ...form.sizePrices,
                                    [sz.id]:
                                      e.target.value === ""
                                        ? ""
                                        : Number(e.target.value),
                                  },
                                })
                              }
                            />
                            </label>
                            <label className="space-y-1 text-xs">
                              <span>{t.sizeCalories}</span>
                            <Input
                              type="number"
                              min="0"
                              dir="ltr"
                              value={form.sizeCalories?.[sz.id] ?? ""}
                              onChange={(e) =>
                                setForm({
                                  ...form,
                                  sizeCalories: {
                                    ...form.sizeCalories,
                                    [sz.id]: e.target.value === "" ? "" : Number(e.target.value),
                                  },
                                })
                              }
                            />
                            </label>
                            <div className="space-y-1 text-xs">
                              <Label htmlFor={`size-image-${sz.id}`}>{t.sizeImage}</Label>
                              <Select value={gallery.includes(form.sizeImages[sz.id]) ? String(gallery.indexOf(form.sizeImages[sz.id])) : "default"}
                                onValueChange={(value) => setForm({ ...form, sizeImages: { ...form.sizeImages, [sz.id]: value === "default" ? "" : gallery[Number(value)] } })}>
                                <SelectTrigger id={`size-image-${sz.id}`}><SelectValue /></SelectTrigger>
                                <SelectContent>
                                  <SelectItem value="default">{t.sizeImageDefault}</SelectItem>
                                  {gallery.map((image, index) => <SelectItem key={index} value={String(index)}>{t.sizeImage} {index + 1}{index === 0 ? ` (${t.coverImage})` : ""}{typeof image !== "string" ? ` · ${image.name}` : ""}</SelectItem>)}
                                </SelectContent>
                              </Select>
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Available Extras */}
            <div className="space-y-3">
              <Label>{t.availableExtras}</Label>
              {extras.length === 0 ? (
                <p className="text-xs text-muted-foreground">
                  {t.noExtrasOptions}
                </p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 p-3 rounded-lg border bg-muted/30">
                  {extras.map((ext) => (
                    <label
                      key={ext.id}
                      className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        className="rounded"
                        checked={(form.availableExtras ?? []).includes(ext.id)}
                        onChange={(e) => {
                          const current = form.availableExtras ?? [];
                          const updated = e.target.checked
                            ? [...current, ext.id]
                            : current.filter((id) => id !== ext.id);
                          setForm({ ...form, availableExtras: updated });
                        }}
                      />
                      <span className="text-sm">
                        {locale === "ar" ? ext.nameAr : ext.nameEn}
                        {ext.price > 0 && (
                          <span className="text-muted-foreground ms-1">
                            (+{ext.price})
                          </span>
                        )}
                      </span>
                    </label>
                  ))}
                </div>
              )}
            </div>

            {/* Ingredients */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <Label>{t.ingredients}</Label>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    setForm({
                      ...form,
                      ingredients: [...(form.ingredients ?? []), { nameEn: "", nameAr: "" }],
                    })
                  }>
                  <Plus className="w-3 h-3" />
                  {t.addIngredient}
                </Button>
              </div>
              {(form.ingredients ?? []).length === 0 ? (
                <p className="text-xs text-muted-foreground">{t.noIngredients}</p>
              ) : (
                <div className="space-y-2">
                  {(form.ingredients ?? []).map((ing, idx) => (
                    <div key={idx} className="grid grid-cols-1 gap-2 items-center sm:grid-cols-5">
                      <div className="sm:col-span-2">
                        <Input
                          value={ing.nameEn}
                          onChange={(e) => {
                            const updated = [...form.ingredients];
                            updated[idx] = { ...updated[idx], nameEn: e.target.value };
                            setForm({ ...form, ingredients: updated });
                          }}
                          placeholder="English"
                          dir="ltr"
                          className="h-8 text-sm"
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <Input
                          value={ing.nameAr}
                          onChange={(e) => {
                            const updated = [...form.ingredients];
                            updated[idx] = { ...updated[idx], nameAr: e.target.value };
                            setForm({ ...form, ingredients: updated });
                          }}
                          placeholder="عربي"
                          className="h-8 text-sm"
                        />
                      </div>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7 text-destructive"
                        onClick={() =>
                          setForm({
                            ...form,
                            ingredients: form.ingredients.filter((_, i) => i !== idx),
                          })
                        }>
                        <Trash2 className="w-3.5 h-3.5" />
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Base Allergies */}
            <div className="space-y-3">
              <Label>{t.baseAllergies}</Label>
              {allergyOptions.length === 0 ? (
                <p className="text-xs text-muted-foreground">
                  {t.noAllergiesOptions}
                </p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 p-3 rounded-lg border bg-muted/30">
                  {allergyOptions.map((alg) => (
                    <label
                      key={alg.id}
                      className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        className="rounded"
                        checked={asIdList(form.allergies).includes(alg.id)}
                        onChange={(e) => {
                          const current = asIdList(form.allergies);
                          const updated = e.target.checked
                            ? [...current, alg.id]
                            : current.filter((id) => id !== alg.id);
                          setForm({ ...form, allergies: updated });
                        }}
                      />
                      <span className="text-sm">
                        {locale === "ar" ? alg.nameAr : alg.nameEn}
                      </span>
                    </label>
                  ))}
                </div>
              )}
            </div>

            {/* Cooking Options */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <Label>{t.cookingOptions}</Label>
                <Button variant="outline" size="sm" onClick={addCookingRow}>
                  <Plus className="w-3 h-3" />
                  {t.addCookingOption}
                </Button>
              </div>
              {form.cookingOptions.map((opt, idx) => (
                <div
                  key={idx}
                  className="grid grid-cols-1 sm:grid-cols-5 gap-2 items-end p-3 rounded-lg border bg-muted/30">
                  <div className="space-y-1">
                    <Label className="text-xs">{t.nameEn}</Label>
                    <Input
                      value={opt.nameEn}
                      onChange={(e) =>
                        updateCookingRow(idx, "nameEn", e.target.value)
                      }
                      dir="ltr"
                      className="h-8 text-sm"
                    />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">{t.nameAr}</Label>
                    <Input
                      value={opt.nameAr}
                      onChange={(e) =>
                        updateCookingRow(idx, "nameAr", e.target.value)
                      }
                      className="h-8 text-sm"
                    />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">{t.priceAdd}</Label>
                    <Input
                      type="number"
                      value={opt.priceAdd}
                      onChange={(e) =>
                        updateCookingRow(
                          idx,
                          "priceAdd",
                          Number(e.target.value),
                        )
                      }
                      dir="ltr"
                      className="h-8 text-sm"
                    />
                  </div>
                  <div className="flex items-center gap-2 pb-1">
                    <Switch
                      checked={opt.isDefault}
                      onCheckedChange={(checked) =>
                        updateCookingRow(idx, "isDefault", checked)
                      }
                    />
                    <span className="text-xs">{t.isDefault}</span>
                  </div>
                  <div className="flex justify-end pb-1">
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-7 w-7 text-destructive"
                      onClick={() => removeCookingRow(idx)}>
                      <Trash2 className="w-3.5 h-3.5" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setItemDialog(false)}>
              {t.cancel}
            </Button>
            <Button onClick={handleSaveItem} disabled={saving}>
              {saving && <Loader2 className="w-4 h-4 animate-spin" />}
              {t.save}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ─── Category Dialog ───────────────────────────────── */}
      <Dialog open={catDialog} onOpenChange={setCatDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {editingCat ? t.editCategory : t.addCategory}
            </DialogTitle>
          </DialogHeader>
          {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>{t.image}</Label>
              <ImageGalleryEditor images={catImages} onChange={setCatImages} maxImages={1} disabled={saving} />
            </div>
            {!editingCat && (
              <div className="space-y-2">
                <Label>ID</Label>
                <Input
                  value={catForm.id}
                  onChange={(e) =>
                    setCatForm({ ...catForm, id: e.target.value })
                  }
                  placeholder="e.g. masoub"
                  dir="ltr"
                />
              </div>
            )}
            <div className="space-y-2">
              <Label>{t.nameEn}</Label>
              <Input
                value={catForm.nameEn}
                onChange={(e) =>
                  setCatForm({ ...catForm, nameEn: e.target.value })
                }
                dir="ltr"
              />
            </div>
            <div className="space-y-2">
              <Label>{t.nameAr}</Label>
              <Input
                value={catForm.nameAr}
                onChange={(e) =>
                  setCatForm({ ...catForm, nameAr: e.target.value })
                }
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setCatDialog(false)}>
              {t.cancel}
            </Button>
            <Button onClick={handleSaveCat} disabled={saving}>
              {saving && <Loader2 className="w-4 h-4 animate-spin" />}
              {t.save}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ─── Extras Dialog ─────────────────────────────────── */}
      <Dialog open={extDialog} onOpenChange={setExtDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editingExt ? t.editExtra : t.addExtra}</DialogTitle>
          </DialogHeader>
          {error && (
            <div className="text-destructive text-sm bg-destructive/10 p-2 rounded">
              {error}
            </div>
          )}
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>{t.nameEn}</Label>
              <Input
                value={extForm.nameEn}
                onChange={(e) =>
                  setExtForm({ ...extForm, nameEn: e.target.value })
                }
                dir="ltr"
              />
            </div>
            <div className="space-y-2">
              <Label>{t.nameAr}</Label>
              <Input
                value={extForm.nameAr}
                onChange={(e) =>
                  setExtForm({ ...extForm, nameAr: e.target.value })
                }
              />
            </div>
            <div className="space-y-2">
              <Label>{t.price}</Label>
              <Input
                type="number"
                value={extForm.price}
                onChange={(e) =>
                  setExtForm({ ...extForm, price: Number(e.target.value) })
                }
                dir="ltr"
              />
            </div>
            <div className="space-y-2">
              <Label>{t.calories}</Label>
              <Input
                type="number"
                min="0"
                value={extForm.calories}
                onChange={(e) =>
                  setExtForm({
                    ...extForm,
                    calories:
                      e.target.value === "" ? "" : Number(e.target.value),
                  })
                }
                dir="ltr"
              />
            </div>
            <div className="space-y-2">
              <Label>{t.triggeredAllergies}</Label>
              <p className="text-xs text-muted-foreground">
                {t.extraAllergiesHint}
              </p>
              {allergyOptions.length === 0 ? (
                <p className="text-xs text-muted-foreground">
                  {t.noAllergiesOptions}
                </p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 p-3 rounded-lg border bg-muted/30">
                  {allergyOptions.map((alg) => (
                    <label
                      key={alg.id}
                      className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        className="rounded"
                        checked={asIdList(extForm.allergyIds).includes(alg.id)}
                        onChange={(e) => {
                          const current = asIdList(extForm.allergyIds);
                          const updated = e.target.checked
                            ? [...current, alg.id]
                            : current.filter((id) => id !== alg.id);
                          setExtForm({ ...extForm, allergyIds: updated });
                        }}
                      />
                      <span className="text-sm">
                        {locale === "ar" ? alg.nameAr : alg.nameEn}
                      </span>
                    </label>
                  ))}
                </div>
              )}
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setExtDialog(false)}>
              {t.cancel}
            </Button>
            <Button onClick={handleSaveExt} disabled={saving}>
              {saving && <Loader2 className="w-4 h-4 animate-spin" />}
              {t.save}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ─── Allergy Dialog ────────────────────────────────── */}
      <Dialog open={algDialog} onOpenChange={setAlgDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {editingAlg ? t.editAllergy : t.addAllergy}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            {!editingAlg && (
              <div className="space-y-2">
                <Label>ID</Label>
                <Input
                  value={algForm.id}
                  onChange={(e) =>
                    setAlgForm({ ...algForm, id: e.target.value })
                  }
                  placeholder="e.g. lactose"
                  dir="ltr"
                />
              </div>
            )}
            <div className="space-y-2">
              <Label>{t.nameEn}</Label>
              <Input
                value={algForm.nameEn}
                onChange={(e) =>
                  setAlgForm({ ...algForm, nameEn: e.target.value })
                }
                dir="ltr"
              />
            </div>
            <div className="space-y-2">
              <Label>{t.nameAr}</Label>
              <Input
                value={algForm.nameAr}
                onChange={(e) =>
                  setAlgForm({ ...algForm, nameAr: e.target.value })
                }
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setAlgDialog(false)}>
              {t.cancel}
            </Button>
            <Button onClick={handleSaveAlg} disabled={saving}>
              {saving && <Loader2 className="w-4 h-4 animate-spin" />}
              {t.save}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
