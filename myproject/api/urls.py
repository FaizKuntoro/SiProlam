from django.urls import path
from . import views

# URL patterns for the api app. Add more routes as needed.
urlpatterns = [
	path('todos/', views.todos_list, name='todos-list'),
	path('todos/<int:pk>/', views.todo_detail, name='todo-detail'),
	path('gold/', views.gold_info, name='gold-info'),
	path('gold/save/', views.save_gold, name='gold-save'),
	path('gold/history/', views.gold_history, name='gold-history'),
	path('gold/predict/', views.gold_predict, name='gold-predict'),
	path('gold/predict/intraday/', views.gold_predict_intraday, name='gold-predict-intraday'),
	path('gold/predict/weekly/', views.gold_predict_weekly, name='gold-predict-weekly'),
	path('gold/predict/history/', views.gold_prediction_history, name='gold-predict-history'),
]
