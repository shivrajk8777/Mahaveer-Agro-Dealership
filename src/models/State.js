import mongoose from 'mongoose';

const CitySchema = new mongoose.Schema({
    name: {
        type: String,
        required: [true, 'City name is required'],
        trim: true,
    },
    isActive: {
        type: Boolean,
        default: true,
    },
}, { _id: true });

const StateSchema = new mongoose.Schema({
    name: {
        type: String,
        required: [true, 'State name is required'],
        trim: true,
        unique: true,
    },
    cities: [CitySchema],
    isActive: {
        type: Boolean,
        default: true,
    },
    createdBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
    },
    updatedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
    },
}, {
    timestamps: true,
});

// Add indexes for efficient searching
StateSchema.index({ name: 1 });
StateSchema.index({ isActive: 1 });
StateSchema.index({ 'cities.name': 1 });

export default mongoose.models.State || mongoose.model('State', StateSchema);
