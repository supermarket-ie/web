# Tesco Apify collector: daily RENEWAL schedule + 7-day coverage tracking.
#
# The collector task definition family (smie-prod-tesco-apify-collect) is
# registered outside Terraform (one revision per image). This file schedules a
# PINNED revision of it, so a schedule never silently picks up a new image.
#
# Retries before expiry: a price leaves latest_prices after 7 days and is due
# for renewal after 4. Renewal runs daily, so a held/failed renewal is retried
# on days 5, 6 and 7 (the 24h request exclusion prevents same-day repeats).
# Spend stays inside the durable $10 campaign cap enforced in the database.

variable "tesco_apify_task_definition" {
  description = "Pinned family:revision of the Tesco Apify collector to schedule, e.g. smie-prod-tesco-apify-collect:13. Empty = no schedule."
  type        = string
  # Version-controlled production pin (bump together with a new image).
  default = "smie-prod-tesco-apify-collect:25"
}

# Monthly renewal spend cap (campaign tesco-renewal-YYYY-MM). Passed to the collector as APIFY_BUDGET_USD and enforced
# HARD by the database ledger (apify_reserve_budget refuses any reservation that would take committed spend over it:
# 'budget_exhausted'). 20 = the owner-approved value since 15 Nov 2026. Raising it (e.g. to 300) needs explicit owner
# approval; the Apify ACCOUNT monthly usage limit (Apify console) is a separate, outer ceiling over all campaigns.
variable "tesco_renewal_monthly_cap_usd" {
  description = "Hard monthly USD cap for the Tesco renewal campaign (database-enforced)."
  type        = number
  # Owner-approved 2 Dec 2026 23:22Z: $50/month (raised from $20; $300 was proposed and declined).
  default = 50
  validation {
    condition     = var.tesco_renewal_monthly_cap_usd > 0 && var.tesco_renewal_monthly_cap_usd <= 300
    error_message = "tesco_renewal_monthly_cap_usd must be > 0 and <= 300."
  }
}
variable "tesco_alert_email" {
  description = "Email subscribed to Tesco renewal/budget alarms (SNS). Empty = the existing operational scrape-alert recipient (var.scrape_alert_email). The recipient must confirm the AWS email."
  type        = string
  default     = ""
}
variable "tesco_renewal_schedule_state" {
  description = "ENABLED or DISABLED for the daily Tesco renewal schedule."
  type        = string
  default     = "ENABLED"
  validation {
    condition     = contains(["ENABLED", "DISABLED"], var.tesco_renewal_schedule_state)
    error_message = "tesco_renewal_schedule_state must be ENABLED or DISABLED."
  }
}

data "aws_caller_identity" "current" {}

locals {
  tesco_apify_on     = local.workers && var.tesco_apify_task_definition != ""
  tesco_apify_family = split(":", var.tesco_apify_task_definition)[0]
}

data "aws_ecs_task_definition" "tesco_apify" {
  count           = local.tesco_apify_on ? 1 : 0
  task_definition = var.tesco_apify_task_definition
}

data "aws_iam_policy_document" "scheduler_tesco_apify" {
  count = local.tesco_apify_on ? 1 : 0
  statement {
    actions   = ["ecs:RunTask"]
    resources = ["arn:aws:ecs:${var.aws_region}:${data.aws_caller_identity.current.account_id}:task-definition/${local.tesco_apify_family}:*"]
  }
  statement {
    actions   = ["iam:PassRole"]
    resources = [aws_iam_role.execution[0].arn, aws_iam_role.task[0].arn]
  }
}

resource "aws_iam_role_policy" "scheduler_tesco_apify" {
  count  = local.tesco_apify_on ? 1 : 0
  name   = "${var.name_prefix}-scheduler-tesco-apify"
  role   = aws_iam_role.scheduler[0].id
  policy = data.aws_iam_policy_document.scheduler_tesco_apify[0].json
}

resource "aws_scheduler_schedule" "tesco_renewal" {
  count = local.tesco_apify_on ? 1 : 0
  name  = "${var.name_prefix}-tesco-renewal-daily"
  state = var.tesco_renewal_schedule_state

  flexible_time_window {
    mode = "OFF"
  }

  # 03:40 UTC: before the 05:10/05:20 Dunnes/SuperValu triggers, so fresh peer
  # data is at most a day old when renewal identity checks run.
  schedule_expression          = "cron(40 3 * * ? *)"
  schedule_expression_timezone = "UTC"

  target {
    arn      = aws_ecs_cluster.this[0].arn
    role_arn = aws_iam_role.scheduler[0].arn

    retry_policy {
      maximum_retry_attempts       = 2
      maximum_event_age_in_seconds = 3600
    }

    ecs_parameters {
      task_definition_arn = data.aws_ecs_task_definition.tesco_apify[0].arn
      launch_type         = "FARGATE"
      network_configuration {
        subnets          = aws_subnet.public[*].id
        security_groups  = [aws_security_group.service[0].id]
        assign_public_ip = true
      }
    }

    input = local.tesco_renewal_input
  }
}

resource "aws_scheduler_schedule" "tesco_renewal_retry" {
  count = local.tesco_apify_on ? 1 : 0
  name  = "${var.name_prefix}-tesco-renewal-retry"
  state = var.tesco_renewal_schedule_state

  flexible_time_window {
    mode = "OFF"
  }

  # 15:40 UTC second pass (2 Dec 2026): if the 03:40 run fails or stops early, due prices are retried the same day
  # instead of losing a whole day of the 3-day (days 4-6) renewal margin. Same input and caps; the 24h per-URL exclusion
  # means anything requested at 03:40 (including holds) is not requested again, so a healthy morning run leaves no work.
  schedule_expression          = "cron(40 15 * * ? *)"
  schedule_expression_timezone = "UTC"

  target {
    arn      = aws_ecs_cluster.this[0].arn
    role_arn = aws_iam_role.scheduler[0].arn

    retry_policy {
      maximum_retry_attempts       = 2
      maximum_event_age_in_seconds = 3600
    }

    ecs_parameters {
      task_definition_arn = data.aws_ecs_task_definition.tesco_apify[0].arn
      launch_type         = "FARGATE"
      network_configuration {
        subnets          = aws_subnet.public[*].id
        security_groups  = [aws_security_group.service[0].id]
        assign_public_ip = true
      }
    }

    input = local.tesco_renewal_input
  }
}

# One renewal configuration for both daily runs.
locals {
  tesco_renewal_input = jsonencode({
    containerOverrides = [
      {
        name = "tesco-apify-collect"
        environment = [
          { name = "APIFY_MODE", value = "renewal" },
          # 2 Dec 2026: 20 x 25 = 500 could not cover a same-day cohort (750 first prices on 24 Nov), so 314 lapsed.
          { name = "APIFY_MAX_BATCHES", value = "40" },
          # Also recover PROVEN prices that lapsed within the last 7 days (expansion mode, renewal budget,
          # unchanged-verification reuse only; scripts/tesco-apify-collect.ts, src/lib/tesco-lapsed-recovery.ts).
          { name = "APIFY_RECOVER_LAPSED_DAYS", value = "7" },
          { name = "APIFY_RECOVER_MAX_BATCHES", value = "20" },
          # Explicit (was the script default of 20): the hard monthly cap, from var.tesco_renewal_monthly_cap_usd.
          { name = "APIFY_BUDGET_USD", value = tostring(var.tesco_renewal_monthly_cap_usd) },
          # 6 Dec 2026: fresh Tesco evidence for unpriced Tesco offers in approved pairs before the 14-day suspension
          # (71 pairs suspended for evidence age, all on the Tesco side). Status rules unchanged; see tesco-pair-evidence-refresh.ts.
          { name = "APIFY_PAIR_REFRESH_DAYS", value = "10" },
          { name = "APIFY_PAIR_REFRESH_MAX_BATCHES", value = "4" },
        ]
      }
    ]
  })
}

# --- 7-day coverage tracking (from the collector's coverage_snapshot events) --
resource "aws_cloudwatch_log_metric_filter" "tesco_fresh_total" {
  count          = local.tesco_apify_on ? 1 : 0
  name           = "${var.name_prefix}-tesco-fresh-total"
  log_group_name = aws_cloudwatch_log_group.app[0].name
  pattern        = "{ $.event = \"coverage_snapshot\" && $.freshTotal = * }"
  metric_transformation {
    name      = "TescoFreshTotal"
    namespace = "Supermarket/Tesco"
    value     = "$.freshTotal"
    unit      = "Count"
  }
}

resource "aws_cloudwatch_log_metric_filter" "tesco_expiring_24h" {
  count          = local.tesco_apify_on ? 1 : 0
  name           = "${var.name_prefix}-tesco-expiring-24h"
  log_group_name = aws_cloudwatch_log_group.app[0].name
  pattern        = "{ $.event = \"coverage_snapshot\" && $.expiring24h = * }"
  metric_transformation {
    name      = "TescoExpiring24h"
    namespace = "Supermarket/Tesco"
    value     = "$.expiring24h"
    unit      = "Count"
  }
}

resource "aws_cloudwatch_log_metric_filter" "tesco_renewals_accepted" {
  count          = local.tesco_apify_on ? 1 : 0
  name           = "${var.name_prefix}-tesco-renewals-accepted"
  log_group_name = aws_cloudwatch_log_group.app[0].name
  pattern        = "{ $.event = \"campaign_summary\" && $.mode = \"renewal\" }"
  metric_transformation {
    name      = "TescoRenewalsAccepted"
    namespace = "Supermarket/Tesco"
    value     = "$.accepted"
    unit      = "Count"
  }
}

# Alarm if the daily renewal did not run (no coverage snapshot in ~26h).
resource "aws_cloudwatch_metric_alarm" "tesco_renewal_missed" {
  count               = local.tesco_apify_on && var.tesco_renewal_schedule_state == "ENABLED" ? 1 : 0
  alarm_name          = "${var.name_prefix}-tesco-renewal-missed"
  namespace           = "Supermarket/Tesco"
  metric_name         = "TescoFreshTotal"
  statistic           = "SampleCount"
  period              = 93600
  evaluation_periods  = 1
  threshold           = 1
  comparison_operator = "LessThanThreshold"
  treat_missing_data  = "breaching"
  alarm_description   = "No Tesco coverage snapshot for 26h: the daily renewal schedule did not run."
  alarm_actions       = local.tesco_alarm_actions
}

# --- Alert delivery (2 Dec 2026: no alarm had an action, so a missed renewal notified nobody) ---------------------------
resource "aws_sns_topic" "tesco_alerts" {
  count = local.tesco_apify_on ? 1 : 0
  name  = "${var.name_prefix}-tesco-alerts"
}
resource "aws_sns_topic_policy" "tesco_alerts" {
  count = local.tesco_apify_on ? 1 : 0
  arn   = aws_sns_topic.tesco_alerts[0].arn
  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [{
      Sid       = "CloudWatchAlarmsPublish"
      Effect    = "Allow"
      Principal = { Service = "cloudwatch.amazonaws.com" }
      Action    = "sns:Publish"
      Resource  = aws_sns_topic.tesco_alerts[0].arn
      Condition = { StringEquals = { "aws:SourceAccount" = data.aws_caller_identity.current.account_id } }
    }]
  })
}
resource "aws_sns_topic_subscription" "tesco_alerts_email" {
  count     = local.tesco_apify_on && local.tesco_alert_endpoint != "" ? 1 : 0
  topic_arn = aws_sns_topic.tesco_alerts[0].arn
  protocol  = "email"
  endpoint  = local.tesco_alert_endpoint
}
locals {
  tesco_alert_endpoint = var.tesco_alert_email != "" ? var.tesco_alert_email : var.scrape_alert_email
  tesco_alarm_actions  = local.tesco_apify_on ? [aws_sns_topic.tesco_alerts[0].arn] : []
}

# --- Renewal budget usage (collector `budget_status` event at the end of every run, read from the ledger) -------------
resource "aws_cloudwatch_log_metric_filter" "tesco_renewal_committed_usd" {
  count          = local.tesco_apify_on ? 1 : 0
  name           = "${var.name_prefix}-tesco-renewal-committed-usd"
  log_group_name = aws_cloudwatch_log_group.app[0].name
  pattern        = "{ $.event = \"budget_status\" && $.mode = \"renewal\" }"
  metric_transformation {
    name      = "TescoRenewalCommittedUsd"
    namespace = "Supermarket/Tesco"
    value     = "$.committedUsd"
    unit      = "None"
  }
}
resource "aws_cloudwatch_metric_alarm" "tesco_renewal_budget_usage" {
  for_each            = local.tesco_apify_on ? { "50pct" = 0.5, "80pct" = 0.8 } : {}
  alarm_name          = "${var.name_prefix}-tesco-renewal-budget-${each.key}"
  namespace           = "Supermarket/Tesco"
  metric_name         = "TescoRenewalCommittedUsd"
  statistic           = "Maximum"
  period              = 86400
  evaluation_periods  = 1
  threshold           = var.tesco_renewal_monthly_cap_usd * each.value
  comparison_operator = "GreaterThanOrEqualToThreshold"
  treat_missing_data  = "notBreaching"
  alarm_description   = "Tesco renewal campaign spend reached ${each.key} of the $${var.tesco_renewal_monthly_cap_usd}/month hard cap."
  alarm_actions       = local.tesco_alarm_actions
}
resource "aws_cloudwatch_log_metric_filter" "tesco_budget_exhausted" {
  count          = local.tesco_apify_on ? 1 : 0
  name           = "${var.name_prefix}-tesco-budget-exhausted"
  log_group_name = aws_cloudwatch_log_group.app[0].name
  pattern        = "{ $.event = \"batch_done\" && $.stopped = \"budget_exhausted\" }"
  metric_transformation {
    name      = "TescoBudgetExhausted"
    namespace = "Supermarket/Tesco"
    value     = "1"
    unit      = "Count"
  }
}
resource "aws_cloudwatch_metric_alarm" "tesco_budget_exhausted" {
  count               = local.tesco_apify_on ? 1 : 0
  alarm_name          = "${var.name_prefix}-tesco-budget-exhausted"
  namespace           = "Supermarket/Tesco"
  metric_name         = "TescoBudgetExhausted"
  statistic           = "Sum"
  period              = 3600
  evaluation_periods  = 1
  threshold           = 1
  comparison_operator = "GreaterThanOrEqualToThreshold"
  treat_missing_data  = "notBreaching"
  alarm_description   = "A Tesco Apify run stopped on its hard campaign cap (budget_exhausted): renewals are no longer being collected."
  alarm_actions       = local.tesco_alarm_actions
}

# --- Freshness after each renewal run: offers still inside 24h of the 7-day cutoff once renewal has finished --------
resource "aws_cloudwatch_log_metric_filter" "tesco_expiring_after_renewal" {
  count          = local.tesco_apify_on ? 1 : 0
  name           = "${var.name_prefix}-tesco-expiring-after-renewal"
  log_group_name = aws_cloudwatch_log_group.app[0].name
  pattern        = "{ $.event = \"coverage_snapshot\" && $.label = \"end\" && $.mode = \"renewal\" }"
  metric_transformation {
    name      = "TescoExpiring24hAfterRenewal"
    namespace = "Supermarket/Tesco"
    value     = "$.expiring24h"
    unit      = "Count"
  }
}
resource "aws_cloudwatch_metric_alarm" "tesco_expiring_after_renewal" {
  count              = local.tesco_apify_on && var.tesco_renewal_schedule_state == "ENABLED" ? 1 : 0
  alarm_name         = "${var.name_prefix}-tesco-expiring-after-renewal"
  namespace          = "Supermarket/Tesco"
  metric_name        = "TescoExpiring24hAfterRenewal"
  statistic          = "Maximum"
  period             = 86400
  evaluation_periods = 1
  # Identity/availability holds normally leave 3-5 offers here; more means renewal fell behind (cap, budget or failures).
  threshold           = 25
  comparison_operator = "GreaterThanThreshold"
  treat_missing_data  = "notBreaching"
  alarm_description   = "After the daily Tesco renewal, more than 25 prices still expire within 24h: renewal is falling behind the 7-day cutoff."
  alarm_actions       = local.tesco_alarm_actions
}
