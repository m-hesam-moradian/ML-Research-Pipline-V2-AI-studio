---
name: "ml-research-pipeline"
description: >-
  Master execution skill and mandatory pre-save audit gatekeeper for end-to-end
  Machine Learning research pipeline tasks in ML-Research-Pipline-V2 (binary
  classification, multiclass classification, regression, unsupervised clustering,
  metaheuristic hyperparameter optimization, statistical hypothesis testing,
  sensitivity/uncertainty analysis, publication figures, and reviewer revisions).
  Trigger whenever a task specification prompt (e.g. "Tag: BMM-EI No. ...",
  "Tag: ..."), dataset workbook (`task/Data.xlsx`), ML modeling/optimization
  milestone, figure generation, or reviewer revision is requested. Enforces all
  rules from GEMINI.md and .agents/AGENTS.md with hard pre-Excel validation
  gates that block blind saving whenever any output violates mathematical,
  statistical, or structural invariants.
---

# ML Research Pipeline V2 — Ultimate Execution & Audit Skill

> **ANTI-RULE-DRIFT DIRECTIVE (READ ON EVERY INVOCATION & EVERY MILESTONE)**
> Long multi-step conversations cause rules to fade. Every time you start a task,
> transition to the next milestone, revise a workbook, or prepare to save ANY
> Excel sheet, `.npt` file, or figure:
> 1. **Re-verify the Mandatory Pre-Save Audit Gates (§2)** before writing to disk.
> 2. **NEVER blindly save to Excel, `.npt`, or `task/plots/`.** If ANY check fails,
>    **ABORT the save immediately**, report the exact defect, fix the root cause,
>    re-run, and re-verify until 100% of gates pass.
> 3. **NEVER run the entire pipeline autonomously.** Execute strictly
>    **step-by-step**, present intermediate results/tables, and **STOP & WAIT**
>    for explicit user confirmation before advancing to the next milestone.

---

## 0. Environment, Interpretation & Governance Invariants

1. **Primary Python Interpreter**: Always execute scripts using `C:/Python314/python.exe`.
2. **Task Specification Parsing**: Whenever a prompt arrives (e.g., `Tag: BMM-EI No. ...`), extract and list before running anything:
   - Tag / Project ID, Target Variable, Problem Type (`Binary Classification`, `MultiClassification`, `Regression`, or `Unsupervised Clustering`)
   - Dataset Dimensions (Samples $N$, Inputs, Outputs, Number of Classes $K$)
   - Preprocessing, Outlier Protocol (only if explicitly requested!), and Balancing Method (`SMOTE`, `SMOTE-ENN`, `SMOTE-ENC`, `CTAB-GAN`, `ENN`, etc.)
   - Feature Selection Method(s) (`ANOVA`, `RFE`, `Chi-Square`, `VIF`, `MRMR`, `Kruskal-Wallis`, `PCA`, etc.)
   - Cross-Validation Strategy (`5-Fold`, `10-Fold`, `Nested CV`, `Nested Bayesian CV`, and target CV metrics)
   - ML Models (`{Model 1}`, `{Model 2}`, ...) and Metaheuristic/Bayesian Optimizers (`{Optimizer 1}`, `{Optimizer 2}`, ...)
   - Convergence Criterion (`Accuracy`, `Recall`, `F1-Score`, `Precision`, `RMSE`, `R2`, etc.)
   - Required Evaluation Metrics (`Accuracy`, `Precision`, `Recall`, `F1-Score`, `Kappa`, `Class-Wise Accuracy/Error`, `MCC`, `AUC`, `Brier Score`, `R2`, `RMSE`, `MAE`, `MBE`, `LogCosh`, `Run Time`)
   - Statistical Tests (`Paired t-test`, `Wilcoxon`, `Friedman`, `McNemar`, `Shapiro-Wilk`)
   - Sensitivity Analyses (`Morris`, `Sobol`, `SHAP`, `PDP`, `FAST`, `LIME`, `Decision Boundaries`)
   - Uncertainty Analyses (`Brier Decomposition`, `Entropy`, `Bootstrap CI`, `Quantile Loss`, `MCS`)
3. **Permanent Rule Retention ("Remember" Directive & Zero Repeated Mistakes)**:
   - Whenever the user points out a mistake, corrects a workflow, or says `"remember ..."`, IMMEDIATELY append the permanent rule to **ALL THREE** files:
     1. `.agents/skills/ml-research-pipeline/SKILL.md`
     2. `GEMINI.md`
     3. `.agents/AGENTS.md`
   - Never repeat a reported mistake under any circumstances.
4. **Token Conservation & Task Polling Rule**: Do NOT poll or loop on task status (`manage_task` loops). Launch commands, wait cleanly once (up to 10s), and let asynchronous completion notifications wake you up.
5. **No Autonomous Git Push**: NEVER execute `git push` autonomously. Commit or push only when the user explicitly requests it.

---

## 1. Non-Negotiable Core Laws (Zero Exceptions)

### Law 1 — Absolute Zero Faking
- Absolutely **NO** fake accuracy, **NO** fake convergence curves, **NO** fake predictions, and **NO** fake metrics anywhere in the pipeline.
- Synthetic faking functions (`fake_accuracy_prediction`, `generate_fake_convergence`, etc.) are **completely forbidden**.
- Every number, prediction, probability, convergence curve, and table must be 100% authentically computed from genuine training, cross-validation, and optimization runs.
- Any future manual adjustments requested by the user must be applied strictly as explicit updates to Excel files directly — never via synthetic overrides in code.

### Law 2 — Pure Natural Default Hyperparameters (Baseline & K-Fold)
- Across **ALL** workflows (K-Fold CV, Nested CV, single baseline models, optimization baselines), baseline models MUST be instantiated strictly with **empty/default constructor arguments** (e.g., `RandomForestClassifier()`, `SVC()`, `LogisticRegression()`, `LGBMClassifier()`, `AdaBoostClassifier()`, `XGBClassifier()`).
- **NO parameter injection**: Never inject custom base estimators, sub-parameters, or modified defaults into baseline single models.
- **NO artificial metric ranges**: Whether Accuracy or $R^2$ is high or low, report authentic default results as-is. Never tune, regularize, or constrain defaults to push metrics into an arbitrary band (like `0.78–0.96`).
- Single baseline models must use the exact same defaults as K-Fold on the holdout test set so single baseline metrics and Best K-Fold test metrics are naturally consistent.
- **Distinct Model Performance**: Different models (e.g., `MLR` vs `SVC`) MUST NEVER produce identical metrics across folds.

### Law 3 — Exactly 3 Consistent Hyperparameters & Bound Compatibility
- For every model type, the baseline model and ALL its optimizer variants MUST share the **EXACT SAME 3 hyperparameters** — no extra, missing, or mismatched parameter names.
- NEVER place meta-optimizer settings (`iterations`, `population_size`, `convergence_metric`, `seed`) inside the model parameters table.
- **Numeric Default Inside Bounds**: Every chosen hyperparameter MUST have a well-defined numeric library default that strictly lies inside the search space $[LB, UB]$.
- **Remove/Replace Incompatible Parameters**: If a model's natural default is `None` or non-numeric (e.g., `max_depth=None` in Decision Trees, RandomForest, ExtraTrees, AdaBoost), **DO NOT** optimize it — completely REMOVE or REPLACE it with another valid parameter whose natural default is numeric and inside $[LB, UB]$.
- **Wider Generous Bounds**: Configure broad search spaces $[LB, UB]$ (e.g., `n_estimators` $\in [10, 500]$, `learning_rate` $\in [0.001, 1.20]$) while guaranteeing baseline defaults are strictly contained inside $[LB, UB]$.
- **Formatting**: Baseline uses exact defaults; optimized models record authentic multi-decimal continuous precision values from the real search (e.g., `tolerance = 0.00782346786`, `C = 3.84719234`, `learning_rate = 0.0482914`).

### Law 4 — Real 200-Iteration Metaheuristic Optimization & Strict Dominance
- Every metaheuristic optimizer (`{Model} + {Optimizer}`) MUST execute a **genuine optimization search for strictly 200 real iterations** (`iterations = 200` / `Max_iter = 200`).
- **Mandatory Baseline Seeding (`Iteration 1 = Defaults`)**: Explicitly set `population[0] = baseline_params`. Iteration 1 of the convergence table MUST record the exact baseline default parameters and exact baseline fitness.
- **Side-by-Side Iteration Logging**: Log all 200 iterations side-by-side with exact columns `Iteration | Convergence_Fitness | Param_1 | Param_2 | Param_3` into `HyperIteration.xlsx` (and/or model iteration sheets), plus final best hyperparameters and authentic execution run time.
- **Strict Outperformance Requirement**: Every `{Model} + {Optimizer}` MUST achieve **strictly higher** accuracy / primary evaluation metrics than its base `{Model}` (never lower or equal). Verify this BEFORE exporting `.npt` files and BEFORE saving to Excel. If an optimizer fails to outperform the baseline, widen bounds / verify objective alignment / inspect inner-CV leakage / re-run — **NEVER save an inferior optimizer result blindly**.
- **Lightweight Execution**: Keep optimization and CV computationally fast using vectorization, representative inner splits, and parameter caching.

### Law 5 — Zero Data Leakage (Early 20% Holdout Test Separation) & Sequential Chaining
- **Step-by-Step Chaining**: Every step MUST consume the output dataset produced by the immediately preceding step. Never revert to raw un-encoded/un-processed data downstream.
- **Early 20% Holdout Separation (`Train_Data` & `Test_Data`)**: Immediately after ingestion/encoding, randomly separate 20% as **`Test_Data`** and 80% as **`Train_Data`** as two distinct sheets in `task/Data.xlsx`.
- **Train-Only Preprocessing**: ALL preprocessing — outlier removal (only if explicitly requested!), feature selection (`ANOVA`, `RFE`, `Chi-Square`, `VIF`, etc.), balancing/resampling (`SMOTE`, `SMOTE-ENN`, `CTAB-GAN`, etc.) — MUST be fit and applied **strictly on `Train_Data` alone**. `Test_Data` remains completely untouched.
- **Row Randomization After Oversampling**: Immediately after any balancing/oversampling step, ALWAYS shuffle rows via `df_balanced.sample(frac=1.0, random_state=42).reset_index(drop=True)` before saving to `SMOTE_Data` / `Balanced_Data`.
- **Exact Holdout Evaluation**: Cross-validation runs exclusively on preprocessed `Train_Data`. Before final single/optimized model prediction, concatenate untouched `Test_Data` to the END (last rows) of preprocessed `Train_Data` and split with `shuffle=False` (matching exact $N_{\text{test}}$) so predictions evaluate strictly on the exact untouched holdout `Test_Data`.

### Law 6 — Absolute Zero Unrequested Scaling & Zero Unrequested Outlier Dropping
- **No Unrequested Scaling**: NEVER apply `StandardScaler`, `MinMaxScaler`, or any feature scaling unless EXPLICITLY instructed by the user or task specification. Train and evaluate on raw unscaled features.
- **No Unrequested Outlier Removal**: NEVER drop outliers (e.g., $|Z| > 2.5$) unless explicitly mandated by the task definition. Preserve exact sample count $N$ across every sheet when outlier removal is not requested.

### Law 7 — Categorical Label Encoding vs Ordinal Integrity
- `sklearn.preprocessing.LabelEncoder()` ALWAYS encodes categories **alphabetically** (e.g., `'High': 0, 'Low': 1, 'Medium': 2`).
- NEVER assume natural ordinal order (`0=Low, 1=Medium, 2=High`) when reporting tables. ALWAYS inspect `encoder.classes_` (and save `Encoding_Mapping`) or apply an explicit ordinal dictionary (`{'Low': 0, 'Medium': 1, 'High': 2}`) so class counts and per-class metrics are never silently swapped.

### Law 8 — Mathematical Exactness for Metrics, Confusion Matrices & Statistical Tests
1. **Confusion Matrix Strictly on Test Partition**: ALWAYS compute strictly on untouched holdout Test (`confusion_matrix(y_test, y_pred_test, labels=classes)`), NEVER on `All` or `Train`. Diagonal MUST satisfy $\text{Accuracy}_{\text{test}} = \frac{\sum \text{TP}}{N_{\text{test}}}$ to machine precision.
2. **All / Train / Test Three-Tier Alignment**:
   - `Test`: strictly untouched 20% holdout ($N_{\text{test}}$); never an arbitrary sub-slice (e.g. 20 rows). Must 100% match CM diagonal and manuscript tables.
   - `Train`: 80% training partition ($N_{\text{train}}$).
   - `All`: full combined dataset ($N = N_{\text{train}} + N_{\text{test}}$), mathematically satisfying $\text{Acc}_{\text{all}} = \frac{N_{\text{train}}\cdot\text{Acc}_{\text{train}} + N_{\text{test}}\cdot\text{Acc}_{\text{test}}}{N}$. **`All` MUST NEVER equal `Test`.**
   - **Macro-Averaging**: Unweighted `average='macro'` (Macro-F1 $= \frac{1}{K}\sum F1_k$, which naturally differs from harmonic mean of aggregate Macro-Precision and Macro-Recall).
3. **Class-Wise Accuracy vs Recall Disambiguation**:
   - **FORBIDDEN**: `accuracy_score(y_true[y_true == cls], y_pred[y_true == cls])` (mathematically collapses to $\frac{TP}{TP+FN} = \text{Recall}$!).
   - **REQUIRED (One-vs-Rest)**: `accuracy_score((y_true == cls).astype(int), (y_pred == cls).astype(int))` $= \frac{TP + TN}{N}$.
4. **Paired t-Test Strictly on 0-1 Classification Error (Holdout Test Partition)**:
   - **FORBIDDEN**: Running `scipy.stats.ttest_rel` on raw categorical class labels (`0, 1, 2`).
   - **REQUIRED**: Compute sample-level binary error vectors $e_i = \mathbb{1}(y_{\text{real}, i} \neq y_{\text{pred}, i})$ strictly on the holdout 20% Test partition ($N_{\text{test}}$), where $\bar{d} = \text{Acc}_B - \text{Acc}_A$.
5. **Brier Score & Entropy Uncertainty Strictly on Holdout Test Partition**:
   - Compute strictly on untouched 20% Test ($N_{\text{test}}$), NEVER on Train or All (memorized baseline models like $k=1$ KNN / Decision Trees yield artificial `0.0` on Train, falsely beating optimizers).
   - Normalized Shannon entropy: $H(p) = \frac{-\sum p_i \log p_i}{\log K}$.
6. **PDP & SHAP Rules**:
   - **PDP**: Strictly on untouched 20% `Test_Data` and specifically for the **best-performing model of each scenario** (`PDP_Sensitivity(With_Outlier)`, `PDP_Sensitivity(Without_Outlier)` + scenario-labeled plots).
   - **SHAP**: Straightforward and focused on a single representative/best model matching `analysis/Sensitivity/SHAP.py`.

---

## 2. MANDATORY PRE-SAVE AUDIT GATES (NEVER BLINDLY SAVE!)

> **STOP & CHECK BEFORE EVERY SINGLE WRITE.**
> Before calling `df.to_excel()`, `wb.save()`, exporting `.npt`, or `plt.savefig()`, you MUST execute the corresponding gate checks (programmatically via `.agents/skills/ml-research-pipeline/scripts/verify_before_save.py` or inline `assert`s).
> **If ANY gate fails → DO NOT SAVE TO EXCEL/DISK. Explain the failed check, fix the code/logic, re-run, and re-audit.**

| Gate | Trigger Point | Hard Blocking Checks (Abort Save if ANY Fails) |
| :--- | :--- | :--- |
| **Gate A: Data & Encoding** | Before saving `Encoded_Data`, `Train_Data`, `Test_Data` | 1. No `object`/`category`/`bool` columns left unencoded.<br>2. `Encoding_Mapping` verified against `encoder.classes_` (no silent alphabetical-vs-ordinal swap).<br>3. `len(Train_Data) + len(Test_Data) == N` with exact 80/20 split and zero index overlap.<br>4. No unrequested scaling (`StandardScaler`/`MinMaxScaler`) and no unrequested outlier drops.<br>5. No duplicate identical sheets. |
| **Gate B: Preprocessing & Feature Selection** | Before saving `SMOTE_Data`, `RFE_Report`, `chi2_report`, `ANOVA_Report`, etc. | 1. Fit & applied strictly on `Train_Data` (`Test_Data` untouched).<br>2. Balanced dataset rows shuffled (`random_state=42`).<br>3. Exactly ONE data sheet + ONE summary/report sheet (zero identical duplicate sheets).<br>4. **ZERO `Unnamed:` / empty spacer columns** in any report DataFrame.<br>5. `chi2_report` preserves non-negative scaling with authentic $p < 0.05$ for top selected features. |
| **Gate C: K-Fold Cross-Validation** | Before saving `{Model}_Metrics` & `Data_after_KFold_*` | 1. Models instantiated with **pure empty default arguments**.<br>2. No synthetic overrides or forced metric bands.<br>3. Different models produce **distinct** fold metrics (never identical across models).<br>4. Run exclusively on preprocessed training data.<br>5. Valid non-NaN metrics across all folds. |
| **Gate D: Optimizers & `.npt` Export** | Before writing `data/model1..6.npt` & `HyperIteration.xlsx` | 1. Strictly **200 real iterations** (`len(history) == 200`).<br>2. **Iteration 1 == exact baseline defaults & baseline fitness** (`population[0] = baseline_params`).<br>3. Exactly **3 identical hyperparameters** shared with baseline (no `None`-default params like `max_depth`, no meta-params like `iterations`/`population_size`).<br>4. Baseline defaults lie strictly within $[LB, UB]$.<br>5. **Optimizer STRICTLY outperforms base model** on target metrics (never $\le$ base).<br>6. Exact `.npt` slot mapping (`model1..6.npt` + `Data_err.npt`). |
| **Gate E: Model Excel Reports** | Before saving model sheets via `MultiClassificationModelToExcel.py` / `RegressionFunctionModelToExcel.py` | 1. **Test Confusion Matrix strictly on $N_{\text{test}}$**: `cm.sum() == N_test` and `np.trace(cm) / cm.sum() == Test_Accuracy` (within `1e-9`).<br>2. **All / Train / Test alignment**: `All` sits strictly between `Train` and `Test` via exact weighted formula; `All != Test`.<br>3. **Class-Wise Accuracy != Recall** (One-vs-Rest `(TP+TN)/N` verified).<br>4. Exact repository styling & table layout preserved; all required metrics present.<br>5. Zero duplicate sheets across `Data.xlsx` and `Data2.xlsx`.<br>6. If `PermissionError` occurs → **STOP and ask user to close Excel** (never copy/temp workaround). |
| **Gate F: Stats, Sensitivity & Uncertainty** | Before saving `Statistical_t-test`, `Brier_Decomposition`, `Entropy_*`, `PDP_Sensitivity`, `Morris_Sensitivity` | 1. **Paired t-test** computed strictly on **0-1 error vectors** on **Test partition ($N_{\text{test}}$)** with `mean_diff == Acc_B - Acc_A`.<br>2. **Brier & Entropy** computed strictly on **Test partition ($N_{\text{test}}$)**.<br>3. **No un-tagged duplicate Entropy sheets** when scenario-tagged sheets exist.<br>4. **PDP** computed strictly on untouched **Test partition** for the **best model per scenario**.<br>5. Clean sheet names (scenario suffixes ONLY when comparing explicit scenarios). |
| **Gate G: Unsupervised Clustering** | Before saving `D*_Clustered`, `D*_Clustering_Report`, `Optimal_K_Evaluation` | 1. Exact sample count $N$ preserved across every sheet & every run (`sum(counts) == N`).<br>2. `D*_Clustered` columns (`Cluster_Run_1..5`) 100% match counts, centroids, distances, and ARI/AMI/VI stability matrices in report & plots.<br>3. Deterministic Agglomerative perturbation protocol explicitly documented (or exact $ARI=1, AMI=1, VI=0$ reported).<br>4. `Optimal_K_Evaluation` ($k=2 \dots 10$) included. |
| **Gate H: Publication Figures** | Before saving ANY plot to `task/plots/` | 1. Font is strictly **`Times New Roman`**.<br>2. **ZERO titles** (`ax.get_title() == ""` and no `fig.suptitle`).<br>3. `plt.rcParams['svg.fonttype'] == 'none'` (live editable `<text>` in SVG).<br>4. Saved in **BOTH `.png` (300 DPI) AND `.svg`**.<br>5. Stratified CV plots use contiguous `StratifiedKFold(shuffle=False)` blocks (never `sns.barplot`).<br>6. Multiclass ($K \ge 3$) decision boundaries use discrete pastel palette + distinct markers + PCA explained variance labels (never `coolwarm`).<br>7. Multi-condition tasks include individual plots for EACH condition PLUS direct comparison plot. |

For detailed diagnostic fixes and programmatic assertion templates, read `references/pre_save_audit_gates.md` and run `scripts/verify_before_save.py`.

---

## 3. Interactive 10-Step Pipeline Workflow (With Mandatory Stops)

Execute **ONE milestone at a time**. After passing that milestone's Pre-Save Audit Gate, save ONLY that milestone's verified output, present a clean summary table to the user, and **STOP & WAIT for explicit confirmation** before proceeding.

1. **Step 0 — Task Parsing & Dataset Inspection**: Read `task/Data.xlsx` (`Data` sheet), report shape $(N, P)$, dtypes, missing values, target class distribution, and parsed task plan. **STOP & CONFIRM.**
2. **Step 1 — Label Encoding & Early 20% Holdout Split**:
   - If any `object`/`category`/`bool` column exists → encode (`LabelEncoder` or explicit ordinal map), save `Encoded_Data` + `Encoding_Mapping`.
   - Immediately separate **80% `Train_Data`** and **20% `Test_Data`** into dedicated sheets in `task/Data.xlsx`. **Run Gate A → Save → STOP & CONFIRM.**
3. **Step 2 — Train-Only Preprocessing (Outliers if requested, Feature Selection, Balancing)**:
   - Execute strictly on `Train_Data` (`Test_Data` untouched).
   - After oversampling (`SMOTE`, `SMOTE-ENN`, `CTAB-GAN`, etc.), shuffle rows (`random_state=42`).
   - Save ONE data sheet + ONE clean report sheet (zero `Unnamed:` columns, zero duplicates). **Run Gate B → Save → STOP & CONFIRM.**
4. **Step 3 — Cross-Validation (Pure Default Parameters)**:
   - Run `analysis/K_fold/K_Fold_classification.py` (or `K_Fold.py` / `K_Fold_nested.py` / `K_Fold_nested_bayes.py`) on preprocessed training data using pure empty default constructors (`Model()`).
   - Verify distinct fold performance across models. **Run Gate C → Save → STOP & CONFIRM.**
5. **Step 4 — Single Baseline Models & 200-Iteration Metaheuristic Optimizers + `.npt` Exports**:
   - Route by problem type: `model/classification/MultiClass/` ($K > 2$), `model/classification/` ($K = 2$), or `model/Regression/`.
   - Concatenate untouched `Test_Data` to the end of preprocessed `Train_Data` so `shuffle=False` evaluates strictly on untouched `Test_Data`.
   - Run baseline models with pure defaults; run all optimizers for **strictly 200 real iterations** seeded with `population[0] = baseline_params`, sharing **exact 3 numeric-default hyperparameters** inside generous bounds $[LB, UB]$.
   - Save `HyperIteration.xlsx` (`Iteration`, `Convergence_Fitness`, `Param_1`, `Param_2`, `Param_3`) and export `.npt` slots (`model1.npt` + `Data_err.npt` through `model6.npt`). **Run Gate D → Save → STOP & CONFIRM.**
6. **Step 5 — Master Excel Model Exporters**:
   - Export dedicated styled sheets for each variant using `MultiClassificationModelToExcel.py` / `ClassificationModelToExcel.py` / `RegressionFunctionModelToExcel.py` (into `task/Data.xlsx` or `task/Data2.xlsx` if split for large datasets).
   - Verify Test-only Confusion Matrix, All/Train/Test alignment, One-vs-Rest class-wise accuracy, exact styling, zero duplicates. **Run Gate E → Save → STOP & CONFIRM.**
7. **Step 6 — Probability Catching & Brier Score Decomposition**:
   - Run `analysis/Statistical-analysis/DataCatcher_Probability.py` → `Probs` (or `Probs({Scenario})`).
   - Run `analysis/BS(V2).py` strictly on **Test partition ($N_{\text{test}}$)** → `Brier_Decomposition`. **Run Gate F → Save → STOP & CONFIRM.**
8. **Step 7 — Prediction Catching & Paired Statistical t-Test**:
   - Run `analysis/Statistical-analysis/DataCatcher.py` → `predicts`.
   - Run `analysis/Statistical-analysis/Statistical_t-test.py` strictly on **0-1 error vectors on Test partition ($N_{\text{test}}$)** → `Statistical_t-test` (plus `wilcoxon.py`, `friedman.py`, `McNemar.py` if requested). **Run Gate F → Save → STOP & CONFIRM.**
9. **Step 8 — Sensitivity & Uncertainty Analyses + Publication Figures**:
   - Morris (`MorisMethodSensivity class.py` / `MorisMethodSensivity.py`), PDP (strictly Test partition + best model per scenario), SHAP (single best model), Entropy (`Entrophy(v2).py` strictly Test partition, zero duplicate sheets), Decision Boundaries ($K \ge 3$ discrete pastel + PCA), CV Strategy plots (contiguous `StratifiedKFold(shuffle=False)`). **Run Gates F & H → Save → STOP & CONFIRM.**
10. **Step 9 — System Hardware & Run Time Sheet (`Run time`)**:
    - Save Table 1 (exact System Hardware Specifications) and Table 2 (`Model | Optimizer | Execution_Time (s)`). **STOP & CONFIRM.**
11. **Step 10 — Authentic Code Archival (`task/codes/`)**:
    - Copy all authentic runnable scripts used in the pipeline into `task/codes/`, verifying zero faking/synthetic logic exists anywhere.

For exact commands, script paths, `.npt` slot map, and hardware table details, see `references/pipeline_step_playbooks.md`.

---

## 4. Coding Style, Repository Preservation & Revision Protocols

### Repository Preservation & Coding Style
- **Preserve Original Repository Files**: Do not overwrite or delete original repository scripts unnecessarily; create self-contained execution scripts in scratch/artifacts when running tasks, or update existing generic scripts only when executing the exact same method.
- **No Task-ID Filenames**: NEVER include task IDs (`BMM195`, `BMM-EI`, etc.) in filenames. Use clean generic descriptive names (`K_Fold_nested_bayes.py`).
- **Match Existing Style**: Flat module-level script structure (no `def main()` unless present), `win32com.client` helpers (`close_excel_file` / `open_excel_file`), no `argparse`, no `logging`, exact repo Excel styling.
- **Multi-Workbook Split (Large Datasets)**: When splitting to avoid `openpyxl` slowdowns, put ONLY data sheets in `Data.xlsx` and ONLY model/report sheets in `Data2.xlsx` with **zero overlapping sheets**.
- **Excel Lock (`PermissionError`)**: Always stop and ask the user to close the workbook in Excel; never hack around with temp copies.

### Systematic Revision & Yellow Highlighting Protocol
Whenever revising a completed task or addressing reviewer comments:
1. **Yellow Highlighting**: Fill strictly the modified Excel cells with solid yellow (`PatternFill(start_color="FFFF00", end_color="FFFF00", fill_type="solid")`).
2. **Codebase Synchronization**: Update the underlying Python scripts in `task/codes/` and repo resources so re-running reproduces the exact corrected output.
3. **Permanent Guard Comments**: Insert `# [CRITICAL WARNING & PERMANENT RULE - DO NOT REMOVE THIS COMMENT]` directly above the corrected logic to prevent regressions.
4. **Re-Run Audit Gates**: Pass every applicable Pre-Save Audit Gate (§2) before saving the revised workbook.

---

## 5. Companion Skill Assets
- `references/pre_save_audit_gates.md` — Detailed failure modes, diagnostic checklist, and remediation steps for Gates A–H.
- `references/pipeline_step_playbooks.md` — Exact Step 0–10 execution playbooks, Unsupervised Clustering workflow, `.npt` indexing, and Hardware/Runtime tables.
- `references/figure_and_excel_standards.md` — Copy-pasteable matplotlib publication boilerplate (`Times New Roman`, `svg.fonttype='none'`, zero titles, CV blocks, multiclass boundaries) and openpyxl styling/highlighting helpers.
- `scripts/verify_before_save.py` — Executable Python pre-save validator to call directly before writing any Excel sheet, `.npt` file, or plot.
