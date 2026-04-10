from pydantic import BaseModel, validator
from sklearn.ensemble import RandomForestRegressor
import numpy as np

class PredictionInput(BaseModel):
    day_of_week: int
    previous_quantity: float
    demand: float

    @validator('day_of_week')
    def validate_day(cls, v):
        if not (0 <= v <= 6):
            raise ValueError('day_of_week must be between 0 and 6')
        return v

class PredictionOutput(BaseModel):
    predicted_surplus: float

_model: RandomForestRegressor = None

def train_model() -> RandomForestRegressor:
    rng = np.random.default_rng(42)
    n = 500
    day = rng.integers(0, 7, n)
    prev_qty = rng.uniform(0, 100, n)
    demand = rng.uniform(0, 100, n)
    surplus = np.maximum(prev_qty - demand + rng.normal(0, 5, n), 0)
    X = np.column_stack([day, prev_qty, demand])
    model = RandomForestRegressor(n_estimators=50, random_state=42)
    model.fit(X, surplus)
    return model

def get_model() -> RandomForestRegressor:
    global _model
    if _model is None:
        _model = train_model()
    return _model

def predict(input: PredictionInput) -> PredictionOutput:
    model = get_model()
    X = np.array([[input.day_of_week, input.previous_quantity, input.demand]])
    result = float(model.predict(X)[0])
    return PredictionOutput(predicted_surplus=max(result, 0.0))
