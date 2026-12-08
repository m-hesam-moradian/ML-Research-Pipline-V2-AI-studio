# [CRITICAL WARNING & PERMANENT RULE - DO NOT REMOVE THIS COMMENT]
# Mandatory Pre-Save Audit Gatekeeper for ML-Research-Pipline-V2.
# Call these validators BEFORE saving any DataFrame to Excel, exporting .npt files,
# or saving figures to task/plots/. Any failed assertion MUST block blind saving.

import numpy as np
import pandas as pd
from sklearn.metrics import accuracy_score, confusion_matrix


def validate_no_unnamed_columns(df, sheet_name="Sheet"):
    bad_cols = [
        c for c in df.columns
        if str(c).strip() == "" or str(c).startswith("Unnamed:")
    ]
    if bad_cols:
        raise AssertionError(
            f"[GATE B FAILED] '{sheet_name}' contains blank/Unnamed columns: {bad_cols}. "
            "Remove spacer DataFrames before saving to Excel."
        )


def validate_split_no_leakage(df_raw, df_train, df_test, expect_exact_n=True):
    if expect_exact_n:
        if len(df_train) + len(df_test) != len(df_raw):
            raise AssertionError(
                f"[GATE A FAILED] Sample count mismatch: Train({len(df_train)}) + "
                f"Test({len(df_test)}) != Raw({len(df_raw)}). Check for unrequested outlier drops."
            )
    ratio = len(df_test) / (len(df_train) + len(df_test))
    if abs(ratio - 0.20) > 0.015:
        raise AssertionError(
            f"[GATE A FAILED] Holdout test ratio is {ratio:.4f}, expected ~0.20 (20%)."
        )
    non_num = df_train.select_dtypes(include=["object", "category", "bool"]).columns.tolist()
    if non_num:
        raise AssertionError(
            f"[GATE A FAILED] Unencoded non-numeric columns remain in Train_Data: {non_num}."
        )


def validate_kfold_distinct(model_fold_scores):
    """model_fold_scores: dict[str, list[float]] mapping model_name -> fold metric list."""
    names = list(model_fold_scores.keys())
    for name, scores in model_fold_scores.items():
        arr = np.asarray(scores, dtype=float)
        if not np.all(np.isfinite(arr)):
            raise AssertionError(f"[GATE C FAILED] Non-finite K-Fold scores in '{name}': {scores}")
    for i in range(len(names)):
        for j in range(i + 1, len(names)):
            a = np.asarray(model_fold_scores[names[i]], dtype=float)
            b = np.asarray(model_fold_scores[names[j]], dtype=float)
            if a.shape == b.shape and np.allclose(a, b, atol=1e-9):
                raise AssertionError(
                    f"[GATE C FAILED] Models '{names[i]}' and '{names[j]}' have identical "
                    "fold metrics. Inspect data leakage or miswired model instances."
                )


def validate_optimizer_run(
    base_params,
    opt_params,
    bounds,
    iter_df,
    base_metric,
    opt_metric,
    higher_is_better=True,
    model_label="Model + Optimizer",
):
    """Validates Law 3 & Law 4 (Gate D) strictly before exporting .npt or HyperIteration.xlsx."""
    forbidden_meta = {"iterations", "max_iter", "population_size", "pop_size", "convergence_metric", "seed"}
    base_keys = list(base_params.keys())
    opt_keys = list(opt_params.keys())

    if len(base_keys) != 3 or set(base_keys) != set(opt_keys):
        raise AssertionError(
            f"[GATE D FAILED] '{model_label}' must share EXACTLY 3 identical hyperparameters "
            f"with baseline. Found base={base_keys}, opt={opt_keys}."
        )
    if any(k.lower() in forbidden_meta for k in base_keys):
        raise AssertionError(
            f"[GATE D FAILED] Meta-optimizer setting found in model parameters table: {base_keys}."
        )
    for k in base_keys:
        val = base_params[k]
        if val is None or isinstance(val, (str, bool)):
            raise AssertionError(
                f"[GATE D FAILED] Parameter '{k}' has incompatible default ({val}). "
                "Remove or replace with a numeric-default parameter inside [LB, UB]."
            )
        lb, ub = bounds[k]
        if not (lb <= val <= ub):
            raise AssertionError(
                f"[GATE D FAILED] Default {k}={val} lies outside bounds [{lb}, {ub}]."
            )

    if len(iter_df) != 200:
        raise AssertionError(
            f"[GATE D FAILED] '{model_label}' has {len(iter_df)} iterations; strictly 200 required."
        )
    expected_cols = ["Iteration", "Convergence_Fitness"] + base_keys
    missing = [c for c in expected_cols if c not in iter_df.columns]
    if missing:
        raise AssertionError(
            f"[GATE D FAILED] Iteration log missing required columns {missing}. "
            f"Found: {list(iter_df.columns)}"
        )

    row1 = iter_df.iloc[0]
    for k in base_keys:
        if not np.isclose(float(row1[k]), float(base_params[k]), rtol=1e-6, atol=1e-9):
            raise AssertionError(
                f"[GATE D FAILED] Iteration 1 parameter '{k}'={row1[k]} does not match "
                f"baseline default {base_params[k]}. Seed population[0] = baseline_params."
            )

    if higher_is_better:
        if not (opt_metric > base_metric):
            raise AssertionError(
                f"[GATE D FAILED] '{model_label}' metric ({opt_metric:.6f}) does NOT strictly "
                f"outperform base ({base_metric:.6f}). Do NOT export .npt or save to Excel."
            )
    else:
        if not (opt_metric < base_metric):
            raise AssertionError(
                f"[GATE D FAILED] '{model_label}' error ({opt_metric:.6f}) is NOT strictly "
                f"lower than base ({base_metric:.6f}). Do NOT export .npt or save to Excel."
            )


def validate_classification_report_alignment(
    y_train,
    y_pred_train,
    y_test,
    y_pred_test,
    reported_train_acc,
    reported_test_acc,
    reported_all_acc,
    reported_cm,
    classes,
):
    """Validates Gate E: Test-only CM, All/Train/Test alignment, and exact diagonal match."""
    n_train = len(y_train)
    n_test = len(y_test)
    n_all = n_train + n_test

    true_cm = confusion_matrix(y_test, y_pred_test, labels=classes)
    cm_arr = np.asarray(reported_cm)
    if cm_arr.sum() != n_test:
        raise AssertionError(
            f"[GATE E FAILED] Confusion Matrix total ({cm_arr.sum()}) != N_test ({n_test}). "
            "Confusion Matrix MUST be computed strictly on untouched Test partition."
        )
    if not np.array_equal(cm_arr, true_cm):
        raise AssertionError(
            "[GATE E FAILED] Reported Confusion Matrix does not match confusion_matrix(y_test, y_pred_test)."
        )

    cm_acc = float(np.trace(cm_arr)) / float(n_test)
    if not np.isclose(cm_acc, reported_test_acc, atol=1e-9):
        raise AssertionError(
            f"[GATE E FAILED] CM diagonal accuracy ({cm_acc:.6f}) != reported Test accuracy ({reported_test_acc:.6f})."
        )

    true_train_acc = accuracy_score(y_train, y_pred_train)
    if not np.isclose(true_train_acc, reported_train_acc, atol=1e-9):
        raise AssertionError(
            f"[GATE E FAILED] True Train accuracy ({true_train_acc:.6f}) != reported ({reported_train_acc:.6f})."
        )

    expected_all_acc = (n_train * reported_train_acc + n_test * reported_test_acc) / n_all
    if not np.isclose(expected_all_acc, reported_all_acc, atol=1e-9):
        raise AssertionError(
            f"[GATE E FAILED] Reported All accuracy ({reported_all_acc:.6f}) != weighted "
            f"All accuracy ({expected_all_acc:.6f}). Never set All equal to Test."
        )


def compute_classwise_ovr_accuracy(y_true, y_pred, classes):
    """Exact One-vs-Rest class-wise accuracy = (TP + TN) / N (never sliced recall)."""
    y_true = np.asarray(y_true)
    y_pred = np.asarray(y_pred)
    return {
        cls: float(accuracy_score((y_true == cls).astype(int), (y_pred == cls).astype(int)))
        for cls in classes
    }


def validate_paired_ttest_01_error(y_test, y_pred_a, y_pred_b, reported_mean_diff):
    """Validates Gate F: Paired t-test strictly on Test partition 0-1 binary error vectors."""
    e_a = (np.asarray(y_test) != np.asarray(y_pred_a)).astype(int)
    e_b = (np.asarray(y_test) != np.asarray(y_pred_b)).astype(int)
    acc_diff = accuracy_score(y_test, y_pred_b) - accuracy_score(y_test, y_pred_a)
    err_diff = float(np.mean(e_a - e_b))
    if not np.isclose(err_diff, acc_diff, atol=1e-9):
        raise AssertionError("[GATE F FAILED] 0-1 error difference does not match Accuracy_B - Accuracy_A.")
    if not np.isclose(abs(reported_mean_diff), abs(acc_diff), atol=1e-6):
        raise AssertionError(
            f"[GATE F FAILED] Reported paired t-test mean diff ({reported_mean_diff:.6f}) does not "
            f"match accuracy difference ({acc_diff:.6f}). Verify ttest_rel ran on 0-1 errors, not class labels."
        )


def validate_no_duplicate_sheets(sheet_dfs_dict):
    """Ensures no two sheets in a workbook save identical DataFrame contents."""
    names = list(sheet_dfs_dict.keys())
    for i in range(len(names)):
        for j in range(i + 1, len(names)):
            df1 = sheet_dfs_dict[names[i]]
            df2 = sheet_dfs_dict[names[j]]
            if df1.shape == df2.shape and list(df1.columns) == list(df2.columns):
                if df1.reset_index(drop=True).equals(df2.reset_index(drop=True)):
                    raise AssertionError(
                        f"[GATE E FAILED] Duplicate identical sheets detected: "
                        f"'{names[i]}' and '{names[j]}'. Remove redundant sheet before saving."
                    )


def validate_figure_before_save(fig, plt_module):
    """Validates Gate H strictly before fig.savefig()."""
    if fig._suptitle is not None and fig._suptitle.get_text().strip():
        raise AssertionError("[GATE H FAILED] Figure has a suptitle; zero titles allowed.")
    for ax in fig.axes:
        if ax.get_title().strip():
            raise AssertionError(
                f"[GATE H FAILED] Axis has title '{ax.get_title()}'; zero titles allowed."
            )
    if plt_module.rcParams.get("svg.fonttype") != "none":
        raise AssertionError("[GATE H FAILED] plt.rcParams['svg.fonttype'] must be 'none'.")
    serif_fonts = plt_module.rcParams.get("font.serif", [])
    if isinstance(serif_fonts, str):
        serif_fonts = [serif_fonts]
    if "Times New Roman" not in serif_fonts:
        raise AssertionError("[GATE H FAILED] 'Times New Roman' missing from font.serif rcParams.")
