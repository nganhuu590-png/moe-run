package com.nganmoe.moerun

import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.os.Build
import android.widget.RemoteViews

class MoeRunWidgetProvider : AppWidgetProvider() {

    companion object {
        const val PREFS_NAME = "moe_run_widget"
        const val KEY_WEEKLY_KM = "weekly_km"
        const val KEY_RANK = "rank_label"
        const val KEY_NEXT_GYM = "next_gym"

        fun updateAllWidgets(context: Context, weeklyKm: String, rankLabel: String, nextGym: String) {
            val prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
            prefs.edit()
                .putString(KEY_WEEKLY_KM, weeklyKm)
                .putString(KEY_RANK, rankLabel)
                .putString(KEY_NEXT_GYM, nextGym)
                .apply()

            val mgr = AppWidgetManager.getInstance(context)
            val ids = mgr.getAppWidgetIds(ComponentName(context, MoeRunWidgetProvider::class.java))
            for (id in ids) {
                renderWidget(context, mgr, id)
            }
        }

        private fun renderWidget(context: Context, mgr: AppWidgetManager, widgetId: Int) {
            val prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
            val km = prefs.getString(KEY_WEEKLY_KM, "0.0 km tuần này") ?: "0.0 km tuần này"
            val rank = prefs.getString(KEY_RANK, "Bậc 1 · Nhập Môn") ?: "Bậc 1 · Nhập Môn"
            val gym = prefs.getString(KEY_NEXT_GYM, "Gym: Ngực · Tay sau · Bụng") ?: "Gym: Ngực · Tay sau · Bụng"

            val views = RemoteViews(context.packageName, R.layout.widget_moe_run).apply {
                setTextViewText(R.id.widget_weekly_km, km)
                setTextViewText(R.id.widget_rank, rank)
                setTextViewText(R.id.widget_next_gym, gym)
            }

            val launchIntent = Intent(context, MainActivity::class.java).apply {
                flags = Intent.FLAG_ACTIVITY_SINGLE_TOP or Intent.FLAG_ACTIVITY_CLEAR_TOP
            }
            val piFlags = PendingIntent.FLAG_UPDATE_CURRENT or
                (if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) PendingIntent.FLAG_IMMUTABLE else 0)
            val pi = PendingIntent.getActivity(context, 0, launchIntent, piFlags)
            views.setOnClickPendingIntent(R.id.widget_root, pi)

            mgr.updateAppWidget(widgetId, views)
        }
    }

    override fun onUpdate(context: Context, appWidgetManager: AppWidgetManager, appWidgetIds: IntArray) {
        for (id in appWidgetIds) {
            renderWidget(context, appWidgetManager, id)
        }
    }
}
