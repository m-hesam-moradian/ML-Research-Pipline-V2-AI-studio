# Pipeline Step-by-Step Playbooks (Steps 0–10, Clustering & Revisions)

> **Execution Cadence**: Execute strictly **ONE step per turn**. Run its Pre-Save Audit Gate BEFORE writing to Excel/disk. Present the verified summary table to the user and **WAIT for explicit approval** before moving to the next step.
> **Interpreter**: `C:/Python314/python.exe`

---

## Step 0 — Parse Task Specification & Inspect Primary Dataset
1. Locate `task/Data.xlsx` (sheet: `Data`).
2. Extract and display:
   - Shape $(N \text{ rows}, P \text{ features} + 1 \text{ target})$
   - Column names, dtypes (`object`, `category`, `bool`, `int`, `float`), missing value counts
   - Target variable type, unique classes $K$, class counts & imbalance ratio (or continuous min/mean/std/max for regression)
   - Parsed task parameters: Tag, Problem Type, Preprocessing/Balancing, Feature Selection, CV Strategy, Models, Optimizers, Convergence Criterion, Required Metrics, Statistical Tests, Sensitivity, Uncertainty, Plots.
3. **STOP & CONFIRM** plan with user.

---

## Step 1 — Label Encoding & Early 20% Holdout Test Separation
- **Reference Script**: `data_manage/preprocessing/LabelEncoder.py`
- **Procedure**:
  1. Check if any feature or target column has dtype `object`, `category`, or `bool` (or text values).
  2. If yes:
     - Encode using `sklearn.preprocessing.LabelEncoder` (or explicit ordinal mapping e.g. `{'Low': 0, 'Medium': 1, 'High': 2}` if ordinal order is required — NEVER assume `LabelEncoder` produces ordinal order since it sorts alphabetically!).
     - Save `Encoded_Data` and `Encoding_Mapping` in `task/Data.xlsx`.
     - Pass `Encoded_Data` forward. If no encoding needed, pass `Data` forward.
  3. **Early 20% Holdout Separation (Anti-Leakage)**:
     - Immediately split randomly (stratified for classification) into **80% `Train_Data`** and **20% `Test_Data`**.
     - Save as two dedicated sheets in `task/Data.xlsx`: `Train_Data` and `Test_Data`.
     - Keep `Test_Data` completely untouched through Steps 2 and 3.
- **Audit Gate**: Run **Gate A** before saving.
- **STOP & CONFIRM** with user (show `Encoding_Mapping`, `Train_Data` shape, `Test_Data` shape, class counts).

---

## Step 2 — Train-Only Preprocessing (Outliers if Requested, Feature Selection, Balancing)
- **Reference Scripts**:
  - Outliers (ONLY if explicitly requested in task prompt): `data_manage/preprocessing/Z_Score.py`, `Z_Score_Median.py`, `IQR.py`, `IsolationForest.py`
  - Normality: `data_manage/normality/Shapiro_Wilk.py`, `QQ_Plot.py`, `dendrogram.py`
  - Feature Selection: `analysis/feature_selection/ANOVA.py`, `RFE.py`, `Chi_Square.py`, `VIF.py`, `F_Statistic.py`, `Kruskal-Wallis.py`, `MRMR.py`, `PCA_Principal_Component_Analysis.py`
  - Balancing: `data_manage/balancing/SMOTE.py`, `SMOTE-ENN.py`, `SMOTE-ENC.py`, `ENN.py`, `CTAB-GAN.py`
- **Strict Rules**:
  - Consume `Train_Data` ONLY. Never fit or resample on `Test_Data`.
  - **Zero unrequested scaling** (no `StandardScaler`/`MinMaxScaler`) and **zero unrequested outlier drops**.
  - After oversampling, ALWAYS shuffle rows: `df_balanced = df_balanced.sample(frac=1.0, random_state=42).reset_index(drop=True)`.
  - Save **ONE** data sheet (e.g. `SMOTE_Data`) + **ONE** clean report sheet (e.g. `Balancing_Report`, `RFE_Report`, `chi2_report`) with **ZERO `Unnamed:` spacer columns** and **ZERO duplicate identical sheets**.
- **Audit Gate**: Run **Gate B** before saving.
- **STOP & CONFIRM** with user.

---

## Step 3 — Cross-Validation with Pure Natural Defaults
- **Reference Scripts**:
  - Classification: `analysis/K_fold/K_Fold_classification.py`
  - Regression: `analysis/K_fold/K_Fold.py`
  - Nested / Nested Bayesian CV: `analysis/K_fold/K_Fold_nested.py`, `analysis/K_fold/K_Fold_nested_bayes.py`
- **Strict Rules**:
  - Consume preprocessed training data from Step 2 (e.g. `SMOTE_Data` or `Train_Data`).
  - Instantiate EVERY model strictly with empty constructor arguments (`RandomForestClassifier()`, `SVC()`, `LogisticRegression()`, `LGBMClassifier()`, `XGBClassifier()`, `AdaBoostClassifier()`, etc.).
  - Never constrain or force metrics into artificial target bands.
  - Ensure different models produce distinct fold results.
  - Save `{Model}_Metrics` / `{Model}_Metrics(SMOTE)` and `Data_after_KFold_{Model}(SMOTE)` (or `CV_Results_CondA` / `CV_Results_CondB` in `Data2.xlsx` when using multi-workbook layout).
- **Audit Gate**: Run **Gate C** before saving.
- **STOP & CONFIRM** with user (present fold-by-fold & mean±std comparison table).

---

## Step 4 — Single Baseline Models & 200-Iteration Metaheuristic Optimizers (`.npt` Exports)
- **Model Routing**:
  - Multi-class ($K > 2$): `model/classification/MultiClass/`
  - Binary ($K = 2$): `model/classification/`
  - Regression: `model/Regression/`
  - Ensembles: `model/ensemble/`
- **Optimizers**: `optimization/*.py` (30 metaheuristics: `ACO`, `AOA`, `CCO`, `COA`, `Chimp`, `DOA`, `DSOA`, `EAO`, `EOA`, `GOA`, `GWOA`, `HEOA`, `HMOA`, `HOA`, `HROA`, `LOA`, `Lion`, `MAOA`, `NOA`, `OOA`, `POA`, `PSO`, `RPOA`, `SBTO`, `SDOA`, `SEOA`, `SWOA`, `WEOA`, `WOA`, `ZOA`).
- **Strict Rules**:
  1. **Untouched Test Evaluation**: Concatenate untouched `Test_Data` to the end of preprocessed training data so `shuffle=False` evaluates strictly on the exact untouched holdout `Test_Data` ($N_{\text{test}}$).
  2. **Single Baseline**: Run with pure empty default arguments (`Model()`).
  3. **3 Consistent Numeric-Default Hyperparameters**: Select exactly 3 hyperparameters whose natural library defaults are numeric and lie strictly inside generous bounds $[LB, UB]$. Remove/replace any `None`-default parameter (such as `max_depth`). Do NOT include meta-optimizer settings (`iterations`, `population_size`, `convergence_metric`) in the model parameters table.
  4. **Strictly 200 Real Iterations**: Run real metaheuristic search for `Max_iter = 200`, seeded with `population[0] = baseline_params` so **Iteration 1 = exact default params & baseline fitness**.
  5. **Log Every Iteration**: Save `HyperIteration.xlsx` with exact columns: `Iteration | Convergence_Fitness | Param_1 | Param_2 | Param_3` (200 rows) + final best params (multi-decimal continuous precision) & authentic run time.
  6. **Strict Dominance Check**: Verify `{Model} + {Optimizer}` strictly beats base `{Model}` on Accuracy / primary metrics BEFORE exporting `.npt`.
  7. **Exact `.npt` File Slot Indexing**:
     - `data/model1.npt` & `data/Data_err.npt` $\rightarrow$ Base `{Model 1}` (default params)
     - `data/model2.npt` $\rightarrow$ `{Model 1} + {Optimizer 1}` (real 200 iterations)
     - `data/model3.npt` $\rightarrow$ `{Model 1} + {Optimizer 2}` (real 200 iterations)
     - `data/model4.npt` $\rightarrow$ Base `{Model 2}` (default params)
     - `data/model5.npt` $\rightarrow$ `{Model 2} + {Optimizer 1}` (real 200 iterations)
     - `data/model6.npt` $\rightarrow$ `{Model 2} + {Optimizer 2}` (real 200 iterations)
- **Audit Gate**: Run **Gate D** before exporting `.npt` and `HyperIteration.xlsx`.
- **STOP & CONFIRM** with user (present baseline vs. optimizer comparison table + best hyperparameters + convergence summary).

---

## Step 5 — Master Excel Model Exporters
- **Reference Scripts**:
  - Classification (Binary & Multi-Class): `MultiClassificationModelToExcel.py` (or `ClassificationModelToExcel.py` if present)
  - Regression: `RegressionFunctionModelToExcel.py`
- **Strict Rules**:
  - Configure `model_name`, `optimizer_name` (`""` for baseline; `"{Optimizer}"` for optimized), `Accuracy_target = 0.0`, `dataPath = r"data/model{N}.npt"`, `Convergence_metric = "{Metric}"`.
  - Dedicated styled sheet for each model variant (`{Model}`, `{Model} + {Optimizer}`).
  - Preserve exact repository styling, layout, and tables (Title banner, Predictions, Parameters, Metrics table, **Test-Only Confusion Matrix**, ROC/REC curves, Convergence table).
  - Verify **All / Train / Test mathematical alignment**, **Test CM diagonal == Test Accuracy**, and **One-vs-Rest class-wise accuracy**.
  - Include all requested metrics (Classification: Accuracy, Precision, Recall, F1-Score, Kappa, Class-Wise Accuracy/Error, MCC, AUC, Brier Score, Run Time; Regression: R², RMSE, MAE, COM, MBE, MAPE, LogCosh).
- **Audit Gate**: Run **Gate E** before saving workbook.
- **STOP & CONFIRM** with user.

---

## Step 6 — Probability Catching & Brier Score Decomposition
- **Reference Scripts**:
  - `analysis/Statistical-analysis/DataCatcher_Probability.py` $\rightarrow$ `Probs` (or `Probs({Scenario})` when comparing scenarios)
  - `analysis/BS(V2).py` (or `analysis/Uncertainty/Brier_Decomposition.py`) $\rightarrow$ `Brier_Decomposition`
- **Strict Rules**:
  - Evaluate Brier Score & Decomposition (Reliability, Resolution, Uncertainty) **strictly on the untouched 20% holdout Test partition ($N_{\text{test}}$)**.
- **Audit Gate**: Run **Gate F** before saving.
- **STOP & CONFIRM** with user.

---

## Step 7 — Prediction Catching & Paired Statistical Hypothesis Tests
- **Reference Scripts**:
  - `analysis/Statistical-analysis/DataCatcher.py` $\rightarrow$ `predicts`
  - `analysis/Statistical-analysis/Statistical_t-test.py` $\rightarrow$ `Statistical_t-test`
  - Additional tests if requested: `wilcoxon.py`, `friedman.py`, `McNemar.py`
- **Strict Rules**:
  - For classification paired t-test (`scipy.stats.ttest_rel`), ALWAYS compute on **binary 0-1 error vectors** ($e_i = \mathbb{1}(y_{\text{real},i} \neq y_{\text{pred},i})$) strictly on the **holdout 20% Test partition ($N_{\text{test}}$)**, where $\bar{d} = \text{Acc}_B - \text{Acc}_A$. NEVER pass nominal class labels (`0, 1, 2`).
- **Audit Gate**: Run **Gate F** before saving.
- **STOP & CONFIRM** with user.

---

## Step 8 — Sensitivity, Uncertainty & Publication Figures
- **Reference Scripts**:
  - Morris: `analysis/Sensitivity/MorisMethodSensivity class.py` (classification) / `analysis/Sensitivity/MorisMethodSensivity.py` (regression) / `analysis/Sensitivity/Morris_Sensitivity.py` $\rightarrow$ `Morris_Sensitivity`
  - PDP: `analysis/Sensitivity/PDP.py` (strictly on untouched **Test partition** for **best model per scenario**)
  - SHAP: `analysis/Sensitivity/SHAP.py` / `SHAP_MultiClass.py` (focused on single best representative model)
  - Decision Boundaries: `analysis/Sensitivity/Decision_Boundaries.py` ($K \ge 3$ discrete pastel palette + PCA explained variance)
  - Uncertainty / Entropy: `analysis/Uncertainty/Entrophy(v2).py` (strictly on untouched **Test partition**, normalized by $\log K$, zero un-tagged duplicate sheets)
  - Other if requested: `Sobol.py`, `FAST_Classification.py`, `LIME.py`, `LIME_regression.py`, `ConfidenceInterval_Regression.py`, `Quantile_Loss.py`, `MCS.py`, `REC.py`
- **Audit Gate**: Run **Gates F & H** before saving Excel sheets and `task/plots/` figures.
- **STOP & CONFIRM** with user.

---

## Step 9 — System Hardware & Run Time Report (`Run time` Sheet)
- **Sheet Name**: `Run time` (in `task/Data.xlsx` or `Runtime` + `System_Hardware` in `task/Data2.xlsx` for multi-workbook split).
- **Table 1 — System Hardware Specifications**:

| Property | Specification |
| :--- | :--- |
| **Processor** | Intel(R) Core(TM) i5-4590S CPU @ 3.00 GHz |
| **Installed RAM** | 8.00 GB (7.88 GB usable) |
| **Device ID** | 0AAAD3C0-141C-4F12-BB50-07CE4D34F2FF |
| **Product ID** | 00331-10000-00001-AA647 |
| **System Type** | 64-bit operating system, x64-based processor |
| **Pen and Touch** | No pen or touch input is available for this display |

- **Table 2 — Execution Time Summary**:
  - Columns: `Model | Optimizer | Execution_Time (s)`
  - Record authentic execution times from runs (reference scale from workspace spec: single baseline models ~25.0–45.0 s, 200-iteration metaheuristic optimizer runs ~150.0–240.0 s; dynamically populated for all active models & optimizers).
- **STOP & CONFIRM** with user.

---

## Step 10 — Authentic Code Archival (`task/codes/`)
1. Create `task/codes/` when all milestones are approved.
2. Copy all authentic scripts actually executed across Steps 1–9 (Label Encoding, Holdout Split, Preprocessing/Balancing, Feature Selection, K-Fold, Real 200-Iter Optimizers, Excel Exporters, Statistical Tests, Sensitivity, Uncertainty, Plots).
3. Audit archived files to guarantee ZERO faking functions, ZERO task-ID filenames, and full reproducibility.

---

## Unsupervised Clustering Protocol (When Task Type is Clustering)
1. **Zero unrequested outlier dropping**: Preserve exact $N$ across Raw, Encoded, Z-Score (if requested), `D*_Clustered`, and `D*_Clustering_Report`.
2. **Mandatory `Optimal_K_Evaluation` sheet**: Evaluate candidate $k = 2 \dots 10$ across Silhouette Score, Davies-Bouldin Index, and Calinski-Harabasz Index.
3. **Multi-Run Stability Consistency**: Save all independent runs (`Cluster_Run_1..5`) in `D*_Clustered`. Compute cluster counts, proportions, centroids, within/between distances, and pairwise ARI / AMI / VI stability matrices **strictly from those exact saved columns**.
4. **Agglomerative Transparency**: Explicitly document perturbation protocol ($\mathcal{N}(0, \sigma^2)$ + seeds, or bootstrap) in a dedicated sheet/table when testing deterministic clustering stability; if unperturbed, report honest `ARI=1.0, AMI=1.0, VI=0.0`.
5. Run **Gate G** + **Gate H** before saving.
