# Pre-Save Audit Gates — Never Blindly Save to Excel, `.npt`, or Figures

Every time a script finishes computing a table, prediction vector, statistical test, clustering run, or figure, **YOU MUST VERIFY THE OUTPUT BEFORE SAVING**. If ANY single condition below fails:
1. **ABORT the save** (do NOT write broken data into `task/Data.xlsx`, `task/Data2.xlsx`, `data/model*.npt`, or `task/plots/`).
2. **Report the failed gate** clearly to the user or diagnose immediately.
3. **Fix the root cause** in the script, re-execute, and re-run the gate until **100% PASS**.

---

## Gate A — Data Ingestion, Encoding & Early 20% Holdout Split
- [ ] **No unencoded non-numeric columns**: `df_encoded.select_dtypes(include=['object', 'category', 'bool']).empty == True`.
- [ ] **Label mapping verified**: Printed `dict(enumerate(le.classes_))` and verified alphabetical mapping vs. intended ordinal presentation (never assume `0=Low, 1=Medium, 2=High` without explicit mapping).
- [ ] **Exact sample count preserved**: If outlier removal was NOT explicitly requested in the task prompt, `len(df_encoded) == len(df_raw)` and `len(Train_Data) + len(Test_Data) == len(df_raw)`.
- [ ] **Strict 80/20 disjoint split**: `set(Train_Data.index).isdisjoint(set(Test_Data.index))` and `abs(len(Test_Data) / N - 0.20) <= 0.01`.
- [ ] **Zero unrequested scaling**: No `StandardScaler` / `MinMaxScaler` applied unless explicitly requested by user.
- [ ] **Zero duplicate sheets**: Sheet names do not duplicate identical DataFrames under aliases.

---

## Gate B — Train-Only Preprocessing, Balancing & Feature Selection
- [ ] **Zero leakage**: All outlier filters, feature selectors (`ANOVA`, `RFE`, `Chi-Square`, `VIF`, `MRMR`, `PCA`), and resamplers (`SMOTE`, `SMOTE-ENN`, `SMOTE-ENC`, `CTAB-GAN`) were fit **strictly on `Train_Data`**. `Test_Data` row count and values are 100% unchanged.
- [ ] **Post-oversampling shuffle**: Balanced `Train_Data` was shuffled via `.sample(frac=1.0, random_state=42).reset_index(drop=True)` so synthetic minority samples are not clustered at the tail.
- [ ] **No identical duplicate sheets**: Exactly ONE data sheet (e.g., `SMOTE_Data`) + ONE report sheet (e.g., `Balancing_Report`). Never save `Balanced_Data` + `SMOTE_Data` + `SMOTE_ENN_LOF_Data` with identical contents.
- [ ] **Zero `Unnamed:` / empty spacer columns**: Every column header in `RFE_Report`, `chi2_report`, `ANOVA_Report`, etc., is a non-empty valid string (`not any(str(c).strip() == '' or str(c).startswith('Unnamed:') for c in df.columns)`).
- [ ] **Authentic `chi2_report` significance**: Non-negative shifting/scaling preserves genuine statistical significance ($p < 0.05$ for top selected features).

---

## Gate C — K-Fold Cross-Validation
- [ ] **Pure library defaults**: Every model in the CV dictionary is instantiated with empty constructor arguments (`Model()`). Zero custom estimators, zero injected regularizers, zero manual tuning.
- [ ] **Zero artificial metric clamping**: No target accuracy/R² band enforcement (e.g., no forcing into `0.78–0.96`).
- [ ] **Distinct model performance**: Pairwise fold metric vectors across different model families (e.g., `MLR` vs `SVC`) are NOT identical (`not np.allclose(folds_A, folds_B)`).
- [ ] **No NaN/Inf values**: All fold metrics and summary means/stds are finite real numbers.
- [ ] **Trained on preprocessed Train partition only**: Never leaked `Test_Data` into K-Fold CV.

---

## Gate D — Metaheuristic Optimizers & `.npt` Exports
- [ ] **Zero faking**: No `fake_accuracy_prediction`, `generate_fake_convergence`, synthetic curve smoothing, or post-hoc prediction tampering anywhere.
- [ ] **Strictly 200 real iterations**: Convergence log has exact row count `len(iter_df) == 200` with `Iteration` running `1..200`.
- [ ] **Iteration 1 == Baseline Defaults**: Row 1 of `iter_df` contains the exact baseline default hyperparameter values (`population[0] = baseline_params`) and the exact baseline fitness score.
- [ ] **Exact 3 identical hyperparameters**: Baseline and every optimizer variant for a given model share the exact same 3 hyperparameter column names. Zero meta-parameters (`iterations`, `population_size`, `convergence_metric`) in the model parameters table.
- [ ] **No `None`/non-numeric defaults in search space**: None of the 3 chosen hyperparameters has a natural library default of `None` (e.g., `max_depth` removed/replaced if default is `None`).
- [ ] **Generous bounds encompassing defaults**: For each of the 3 parameters, `LB <= default_val <= UB` strictly holds, and bounds are sufficiently wide for genuine global exploration.
- [ ] **Multi-decimal continuous precision**: Tuned continuous parameters reflect real search precision (e.g., `0.0482914`, `3.84719234`), not hand-typed round integers when continuous.
- [ ] **Strict Dominance (`Optimizer > Base`)**: Every `{Model} + {Optimizer}` achieves **strictly higher** primary accuracy/R² (and better/aligned error metrics) than its base `{Model}` on CV and Test. **HARD ABORT if `opt_metric <= base_metric`!**
- [ ] **Exact `.npt` slot integrity**:
  - `data/model1.npt` + `data/Data_err.npt` = Base `{Model 1}`
  - `data/model2.npt` = `{Model 1} + {Optimizer 1}`
  - `data/model3.npt` = `{Model 1} + {Optimizer 2}`
  - `data/model4.npt` = Base `{Model 2}`
  - `data/model5.npt` = `{Model 2} + {Optimizer 1}`
  - `data/model6.npt` = `{Model 2} + {Optimizer 2}`

---

## Gate E — Master Model Excel Reports (`Data.xlsx` / `Data2.xlsx`)
- [ ] **Test-only Confusion Matrix**:
  - `cm.sum() == N_test` (strictly the untouched 20% holdout count, NEVER `N_all` or `N_train` or an arbitrary 20-row slice).
  - `abs(np.trace(cm) / cm.sum() - test_accuracy) < 1e-9`.
- [ ] **All / Train / Test Three-Tier Mathematical Alignment**:
  - `N_all == N_train + N_test`.
  - `abs(acc_all - (N_train * acc_train + N_test * acc_test) / N_all) < 1e-9`.
  - `All` row is NOT identical to `Test` row.
  - Macro-F1 equals unweighted arithmetic mean of per-class F1 scores (`average='macro'`).
- [ ] **Class-Wise Accuracy != Recall Bug**:
  - Verified One-vs-Rest formula: `accuracy_score((y_true == c).astype(int), (y_pred == c).astype(int))`.
  - Never computed via `accuracy_score(y_true[y_true == c], y_pred[y_true == c])`.
- [ ] **Exact repository template & styling**: Title banner, Predictions, Parameters, Metrics table, Test Confusion Matrix, ROC curves / REC curve, and Convergence table intact; no required metrics dropped.
- [ ] **Zero duplicate/overlapping sheets** between `Data.xlsx` and `Data2.xlsx`.
- [ ] **Excel lock check**: On `PermissionError`, stop immediately and ask the user to close Excel — zero temp-file workarounds.

---

## Gate F — Statistical Tests, Calibration, Sensitivity & Uncertainty
- [ ] **Paired t-test on 0-1 error vector (Test partition only)**:
  - Input vectors are `e_A = (y_test != y_pred_A).astype(int)` and `e_B = (y_test != y_pred_B).astype(int)` of length `N_test`.
  - Verified `abs((e_A.mean() - e_B.mean()) - (acc_B - acc_A)) < 1e-9`.
  - Never passed raw categorical labels (`0, 1, 2`) to `ttest_rel`.
- [ ] **Brier Score Decomposition strictly on Test partition ($N_{\text{test}}$)**:
  - Probabilities sliced to the last `N_test` holdout rows before calling Brier decomposition.
  - Verified baseline models do not exhibit artificial `0.0000` training memorization artifacts.
- [ ] **Entropy Uncertainty strictly on Test partition ($N_{\text{test}}$)**:
  - Sliced strictly to holdout Test (`N_test`).
  - Normalized by `log(K)`.
  - Zero redundant un-tagged duplicate sheets (`Entropy_Summary`, `Entropy_Uncertainty`) alongside scenario-tagged sheets (`Entropy_Summary(Scenario)`, `Entropy_Uncertainty(Scenario)`).
- [ ] **PDP Sensitivity strictly on Test partition & Best Model per Scenario**:
  - Evaluated only on untouched `Test_Data`.
  - Computed specifically for the highest-performing model of each scenario with scenario-labeled sheet & plot names.
- [ ] **Clean sheet naming**: Scenario suffixes (e.g. `(RFE)`, `(With_Outlier)`) ONLY used when explicitly comparing multiple scenarios.

---

## Gate G — Unsupervised Clustering & Stability Matrices
- [ ] **Sample count invariant**: Every sheet (`Raw`, `Encoded`, `Z_Score`, `D*_Clustered`, `D*_Clustering_Report`) has exact sample count `N`, and every run's cluster counts sum to `N`.
- [ ] **100% Label-to-Report-to-Figure Consistency**: Cluster counts, proportions, centroids, within/between distances, and stability matrices (ARI, AMI, VI) are computed directly from the exact saved `Cluster_Run_1..5` columns in `D*_Clustered`.
- [ ] **Deterministic algorithm transparency**: If Agglomerative clustering is run with perturbation/bootstrapping, the exact protocol ($\mathcal{N}(0, \sigma^2)$, seeds) is documented in a dedicated sheet/table AND exact perturbed labels are saved; if unperturbed, exact `ARI=1.0, AMI=1.0, VI=0.0` is reported honestly.
- [ ] **Optimal $K$ sheet present**: `Optimal_K_Evaluation` documents candidate $k = 2 \dots 10$ across Silhouette, Davies-Bouldin, and Calinski-Harabasz.

---

## Gate H — Publication-Grade Figures
- [ ] **Font**: `Times New Roman` set globally (`font.family = 'serif'`, `font.serif = ['Times New Roman', ...]`).
- [ ] **Zero titles**: No `ax.set_title(...)` and no `fig.suptitle(...)` anywhere on the figure.
- [ ] **Editable SVG text**: `plt.rcParams['svg.fonttype'] = 'none'` confirmed before `savefig`.
- [ ] **Dual output**: Both `.png` (300 DPI) and `.svg` exist in `task/plots/` and are non-empty.
- [ ] **Stratified CV plot**: Contiguous blocks using `y_sorted = y[np.argsort(y, kind='stable')]` and `StratifiedKFold(shuffle=False)` (Outer + Inner blocks for nested CV). Never an accuracy barplot.
- [ ] **Multiclass ($K \ge 3$) decision boundary**: Discrete pastel palette + distinct geometric markers (`o`, `s`, `^`) + PCA 2D projection with explained variance % on axes labels. Never `coolwarm`.
- [ ] **Multi-condition coverage**: Individual plots for EACH condition (Condition A, Condition B, ...) PLUS direct comparison plot (A vs B).
