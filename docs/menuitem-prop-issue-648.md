# MenuItem Property Issue 648 (`simhubConnector` `STATUS_MENUITEM`)

Date: 2026-12-28

## Issue Summary

In the web designer code generator UI (`UIPluginItem.tsx`), the `simhubConnector` ("Simhub serial connector") plugin's `STATUS_MENUITEM` property ("Connection Status menu item (-1 none)") was rendering as a Font editor instead of a MenuItem selector dropdown, even though `UIPluginItem.tsx` already contained handling for `PropertyValidationMode.MENUITEM`.

## Root Cause

1. **Backend validation mode mismatch**:
   In `web-designer/tcmenu-code-generator/src/main/java/com/thecoderscorner/menu/editorui/generator/validation/MenuItemValidationRules.java`, `getValidationInfo()` returned:
   ```java
   new PropValidationInfo(PropValidationInfo.PropertyValidationMode.FONT, 0, 0, itemTypeText(filter), List.of())
   ```
   instead of `PropValidationInfo.PropertyValidationMode.MENUITEM`. Because the serialized validation metadata reported `mode: "FONT"`, the frontend rendered `FontDescriptionEditor` rather than the `<select>` menu item picker.

2. **Frontend `"No Item"` value mismatch**:
   In `web-designer/tcmenugen/src/generator/UIPluginItem.tsx`, the `PropertyValidationMode.MENUITEM` branch used `""` as the `"No Item"` option value and treated any non-empty value not in `items` as `"invalid-input"`. However, the backend `MenuItemValidationRules` initializes `"None"` with `"-1"` (and the property label states `(-1 none)`), so `"-1"` was not matched to `"No Item"` and could be marked `invalid-input`.

## Changes Made

- **`web-designer/tcmenu-code-generator/src/main/java/com/thecoderscorner/menu/editorui/generator/validation/MenuItemValidationRules.java`**
  - Updated `getValidationInfo()` to return `PropValidationInfo.PropertyValidationMode.MENUITEM` instead of `FONT`.

- **`web-designer/tcmenugen/src/generator/UIPluginItem.tsx`**
  - Updated `PropertyValidationMode.MENUITEM` rendering to use `"-1"` for the `"No Item"` `<option>` value and `value={prop.latestValue || "-1"}`.
  - Updated the `invalid-input` check so `"-1"` and empty values are treated as valid non-selected state (`const isNone = !prop.latestValue || prop.latestValue === "-1"`).

- **`web-designer/tcmenu-code-generator/src/test/java/com/thecoderscorner/menu/editorui/generator/validation/CannedPropertyValidatorsTest.java`**
  - Added `testMenuItemValidator()` verifying `PropertyValidationMode.MENUITEM` and `menuItemFilter` values (`"boolean"` and `"*"`).

- **`web-designer/tcmenugen/src/generator/UIPluginItem.test.tsx`**
  - Added unit tests verifying that `UIPluginItem` renders a filtered `<select>` for `PropertyValidationMode.MENUITEM`, selects `"-1"` (`"No Item"`) without `invalid-input`, emits `"2"` on selection change, and marks unknown non-default IDs (e.g. `"99"`) with `invalid-input`.

## Verification

- **Java tests**:
  ```bash
  mvn test -pl web-designer/tcmenu-code-generator -am -Dsurefire.failIfNoSpecifiedTests=false
  ```
  - Result: `BUILD SUCCESS` — 153 tests passed in `tcMenuJavaAPI`, 117 tests passed in `tcmenu-code-generator` (0 failures, 0 errors, 0 skips).

- **Frontend tests**:
  ```bash
  npm --prefix web-designer/tcmenugen test -- --run
  ```
  - Result: 16 test files, 136 tests passed.
