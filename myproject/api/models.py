from django.db import models

# Create your models here.
from django.db import models

class Todo(models.Model):
    title = models.CharField(max_length=100)
    completed = models.BooleanField(default=False)

    def __str__(self):
        return self.title


class GoldPrice(models.Model):
    """Store fetched gold prices. Run makemigrations/migrate to create the table.

    If this table is managed externally, set `managed = False` and `db_table = 'api_goldprice'`.
    """
    ticker = models.CharField(max_length=50, default='GC=F')
    price = models.DecimalField(max_digits=18, decimal_places=6)
    fetched_at = models.DateTimeField()

    def __str__(self):
        return f"{self.ticker} @ {self.price} ({self.fetched_at})"
