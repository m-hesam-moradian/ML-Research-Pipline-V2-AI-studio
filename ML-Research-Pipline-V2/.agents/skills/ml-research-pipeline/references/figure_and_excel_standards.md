# Figure Publication Standards, Excel Architecture & Revision Templates

## 1. Publication-Grade Matplotlib Boilerplate (Mandatory on EVERY Plot)

```python
# [CRITICAL WARNING & PERMANENT RULE - DO NOT REMOVE THIS COMMENT]
# Publication Standards: Times New Roman font, editable SVG text (svg.fonttype='none'),
# dual PNG (300 DPI) + SVG export in task/plots/, and ABSOLUTELY ZERO TITLES on figures.

import os
import matplotlib.pyplot as plt

plt.rcParams['font.family'] = 'serif'
plt.rcParams['font.serif'] = ['Times New Roman', 'DejaVu Serif', 'serif']
plt.rcParams['axes.unicode_minus'] = False
plt.rcParams['svg.fonttype'] = 'none'  # Keep SVG text live & editable (never vector paths)

def save_publication_figure(fig, filename_stem, out_dir="task/plots"):
    os.makedirs(out_dir, exist_ok=True)

    # Hard Gate H checks BEFORE saving
    if fig._suptitle is not None and fig._suptitle.get_text().strip():
        raise AssertionError("GATE H FAILED: fig.suptitle is forbidden (Zero Titles on Figures).")
    for ax in fig.axes:
        if ax.get_title().strip():
            raise AssertionError(f"GATE H FAILED: ax.set_title('{ax.get_title()}') is forbidden.")
    if plt.rcParams.get('svg.fonttype') != 'none':
        raise AssertionError("GATE H FAILED: plt.rcParams['svg.fonttype'] must be 'none'.")

    png_path = os.path.join(out_dir, f"{filename_stem}.png")
    svg_path = os.path.join(out_dir, f"{filename_stem}.svg")
    fig.savefig(png_path, dpi=300, bbox_inches='tight')
    fig.savefig(svg_path, format='svg', bbox_inches='tight')
    plt.close(fig)
    return png_path, svg_path
```

---

## 2. Stratified Cross-Validation Splitting Strategy Plot (Contiguous Blocks)

- **NEVER** draw an accuracy barplot (`sns.barplot`) when asked for a Stratified CV splitting strategy plot.
- **ALWAYS** sort samples by class stably (`y_sorted = y[np.argsort(y, kind='stable')]`) and use `StratifiedKFold(n_splits=n_splits, shuffle=False)` so both the bottom `class` bar and every fold row render as solid, contiguous rectangular color blocks (zero pixel speckling / barcode noise).
- For Nested CV (e.g., Condition B), display BOTH Outer Folds and Inner Folds with solid contiguous blocks.

```python
import numpy as np
from sklearn.model_selection import StratifiedKFold

order = np.argsort(y, kind='stable')
X_sorted = X[order]
y_sorted = y[order]
cv = StratifiedKFold(n_splits=5, shuffle=False)
# Plot official scikit-learn plot_cv_indices layout (zero title!)
```

---

## 3. Multiclass Decision Boundaries ($K \ge 3$ Classes)

- **NEVER** use binary continuous colormaps (`coolwarm`, `RdBu`) for $K \ge 3$.
- **ALWAYS** project high-dimensional features with PCA(2), label axes with explained variance percentages (`PC1 (XX.X% Variance)`, `PC2 (YY.Y% Variance)`), use a discrete pastel palette for decision regions (`['#D6E4F0', '#FCF0CF', '#FADBD8', '#D5F5E3', '#E8DAEF']`), distinct geometric markers (`['o', 's', '^', 'D', 'P']`), and high-contrast scatter point colors.
- Omit titles (`ax.set_title` / `fig.suptitle`) and export via `save_publication_figure`.

---

## 4. Multi-Condition Plot Coverage

When comparing multiple protocols/conditions (e.g., Condition A vs Condition B, or With Outlier vs Without Outlier):
- Generate ALL requested downstream plots (Calibration & ECE, Precision-Recall, Confidence Intervals, PDP, etc.) for **EACH condition individually** PLUS a **direct comparative plot (Condition A vs Condition B)**.

---

## 5. Multi-Workbook Architecture (`Data.xlsx` vs `Data2.xlsx`)

For large datasets where writing all sheets into one workbook causes `openpyxl` slowdowns:
- **`task/Data.xlsx`** (DATA ONLY):
  `Data`, `Encoded_Data`, `Encoding_Mapping`, `Train_Data`, `Test_Data`, `Data_after_TrainTestSplit`
- **`task/Data2.xlsx`** (MODEL RESULTS & REPORTS ONLY):
  `Metrics_Summary`, `CV_Results_CondA`, `CV_Results_CondB`, `Hyperparam_Iterations`, `Confidence_Intervals`, `Calibration_ECE`, `PR_AUC`, `Runtime`, `System_Hardware`, and dedicated styled model sheets (`{Model}`, `{Model} + {Optimizer}`)
- **INVARIANT**: Strictly **ZERO overlapping/duplicate sheet names** between `Data.xlsx` and `Data2.xlsx`.

---

## 6. Sheet Naming Discipline
- Default clean names when running a single pipeline:
  `predicts`, `Statistical_t-test`, `McNemar`, `Probs`, `Brier_Decomposition`, `Morris_Sensitivity`, `Entropy_Uncertainty`, `Entropy_Summary`, `Run time`
- Scenario-suffixed names ONLY when explicitly comparing scenarios (e.g., `PDP_Sensitivity(With_Outlier)`, `PDP_Sensitivity(Without_Outlier)`, `Entropy_Summary(With_Outlier)`). When using scenario-tagged sheets, NEVER keep un-tagged duplicate copies alongside them.

---

## 7. Excel COM Lock Handling (`win32com.client`)

- Match the repository's standard `close_excel_file` / `open_excel_file` pattern.
- If `PermissionError` occurs on save: **STOP immediately and ask the user to close the Excel file first.** NEVER silently write to a temp copy or alternate filename.

---

## 8. Revision Workflow — Yellow Highlighting & Guard Comments

Whenever applying a task revision or fixing a reviewer issue:
1. Highlight **strictly the modified cells** with solid yellow:
```python
from openpyxl.styles import PatternFill

YELLOW_FILL = PatternFill(start_color="FFFF00", end_color="FFFF00", fill_type="solid")
cell.fill = YELLOW_FILL
```
2. Synchronize the corresponding Python scripts in `task/codes/` and repo resources so re-running reproduces the exact revised output.
3. Add a permanent guard comment above the fixed logic:
```python
# [CRITICAL WARNING & PERMANENT RULE - DO NOT REMOVE THIS COMMENT]
```
