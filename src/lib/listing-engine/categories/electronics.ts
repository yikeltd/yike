import type { CategoryManifest } from "../types";
import { ELECTRONICS_PHOTO_RULES } from "../photo-schema/rules";
import { ELECTRONICS_CATEGORIES, ELECTRONICS_CONDITIONS } from "@/lib/marketplace/electronics-specs";

const categoryOptions = ELECTRONICS_CATEGORIES.map((c) => ({
  value: c.id,
  label: c.label,
}));
const conditionOptions = ELECTRONICS_CONDITIONS.map((c) => ({
  value: c.value,
  label: c.label,
}));

export const ELECTRONICS_CATEGORY_MANIFEST: CategoryManifest = {
  id: "electronics",
  version: 1,
  label: "Electronics",
  assetType: "ELECTRONICS",
  submitAdapter: "electronics",
  steps: [
    { id: "category", title: "Category", fieldIds: ["product_category"] },
    {
      id: "product",
      title: "Product",
      fieldIds: ["brand", "model", "item_condition", "warranty"],
    },
    { id: "location", title: "Location", fieldIds: ["state", "city", "area"] },
    { id: "pricing", title: "Pricing", fieldIds: ["title", "price", "description"] },
    { id: "photos", title: "Photos", fieldIds: [] },
    { id: "review", title: "Review", fieldIds: [] },
  ],
  fields: [
    {
      id: "product_category",
      label: "Product type",
      input: "select",
      required: true,
      options: categoryOptions,
      submitKey: "product_category",
    },
    {
      id: "brand",
      label: "Brand",
      input: "text",
      required: true,
      placeholder: "e.g. Samsung",
      submitKey: "brand",
    },
    {
      id: "model",
      label: "Model",
      input: "text",
      required: true,
      placeholder: "e.g. Galaxy A55",
      submitKey: "model",
    },
    {
      id: "item_condition",
      label: "Condition",
      input: "select",
      required: true,
      options: conditionOptions,
      submitKey: "item_condition",
    },
    {
      id: "warranty",
      label: "Warranty",
      input: "select",
      options: [
        { value: "none", label: "No warranty" },
        { value: "seller", label: "Seller warranty" },
        { value: "manufacturer", label: "Manufacturer warranty" },
      ],
      submitKey: "warranty",
    },
    {
      id: "state",
      label: "State",
      input: "select",
      required: true,
      dependsOn: { watch: [], optionsFrom: "geo.states" },
      submitKey: "state",
    },
    {
      id: "city",
      label: "City",
      input: "text",
      required: true,
      submitKey: "city",
    },
    {
      id: "area",
      label: "Area",
      input: "text",
      submitKey: "area",
    },
    {
      id: "title",
      label: "Listing title",
      input: "text",
      required: true,
      submitKey: "title",
    },
    {
      id: "price",
      label: "Price (₦)",
      input: "currency",
      required: true,
      validation: [{ type: "min", value: 1 }],
      submitKey: "price",
    },
    {
      id: "description",
      label: "Description",
      input: "textarea",
      required: true,
      validation: [{ type: "minLength", value: 40 }],
      submitKey: "description",
    },
  ],
  photo: ELECTRONICS_PHOTO_RULES,
  autofill: {
    titleRecipe: ["brand", "model", "city"],
    descriptionRecipe: "off",
    photoChecklistFromTips: true,
  },
  review: {
    checklist: ["photos", "price", "location", "product"],
    showLivePreview: true,
    successMessageAfterSubmitOnly: true,
  },
};