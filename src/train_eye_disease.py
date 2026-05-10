import os
import torch
import torch.nn as nn
import torch.optim as optim
from torch.utils.data import DataLoader, Dataset, random_split
from torchvision import transforms, models
from PIL import Image
import json
from collections import Counter

def get_eye_disease_model(num_classes=8, model_name='mobilenet_v2'):
    """
    Load a pre-trained model and modify the final layer for eye disease classification
    """
    if model_name == 'mobilenet_v2':
        model = models.mobilenet_v2(weights='IMAGENET1K_V1')
        model.classifier[1] = nn.Linear(model.last_channel, num_classes)
    elif model_name == 'efficientnet_b0':
        model = models.efficientnet_b0(weights='IMAGENET1K_V1')
        model.classifier[1] = nn.Linear(model.classifier[1].in_features, num_classes)
    elif model_name == 'resnet50':
        model = models.resnet50(weights='IMAGENET1K_V1')
        model.fc = nn.Linear(model.fc.in_features, num_classes)
    else:
        raise ValueError(f"Model {model_name} not supported")
        
    return model


class EyeDiseaseDataset(Dataset):
    """
    Dataset for Eye Disease Classification
    Supports ODIR-5K style folder structure or simple folder-per-class structure
    
    ODIR-5K Classes:
    - Normal (N)
    - Diabetes Retinopathy (D)
    - Glaucoma (G)
    - Cataract (C)
    - Age Related Macular Degeneration (A)
    - Hypertension (H)
    - Branch Retinal Vein Occlusion (BRVO)
    - Retinitis Pigmentosa (RP)
    """
    
    CLASS_MAPPING = {
        'normal': 0,
        'diabetes_retinopathy': 1,
        'glaucoma': 2,
        'cataract': 3,
        'macular_degeneration': 4,
        'hypertension': 5,
        'brvo': 6,
        'retinitis_pigmentosa': 7
    }
    
    # Also support simplified class names from predictions.py
    EXTENDED_CLASS_MAPPING = {
        'normal': 0,
        'cataract': 3,
        'diabetic_retinopathy': 1,
        'glaucoma': 2,
        'macular_degeneration': 4,
        'hypertension': 5,
        'brvo': 6,
        'retinitis_pigmentosa': 7,
        'conjunctivitis': 0,  # Map to normal for now
        'blepharitis': 0,
        'floaters': 0,
        'dry_eyes': 0,
        'keratitis': 0,
        'retinal_detachment': 0,  # Emergency - should be caught by other symptoms
        'uveitis': 0,
        'chalazion': 0,
        'ptosis': 0,
        'strabismus': 0,
        'amblyopia': 0
    }
    
    def __init__(self, data_dir, transform=None, mode='folder'):
        """
        Args:
            data_dir: Root directory containing class folders or ODIR-5K structure
            transform: PyTorch transforms for augmentation
            mode: 'folder' for simple class folders, 'odir' for ODIR-5K format
        """
        self.data_dir = data_dir
        self.transform = transform
        self.mode = mode
        self.classes = list(self.CLASS_MAPPING.keys())
        self.num_classes = len(self.classes)
        
        self.samples = []
        self.labels = []
        
        if mode == 'folder':
            self._load_folder_mode()
        elif mode == 'odir':
            self._load_odir_mode()
    
    def _load_folder_mode(self):
        """Load from simple folder structure: data_dir/class_name/image.jpg"""
        for class_name in os.listdir(self.data_dir):
            class_path = os.path.join(self.data_dir, class_name)
            if not os.path.isdir(class_path):
                continue
            
            # Map to our class index
            class_idx = self.EXTENDED_CLASS_MAPPING.get(class_name.lower(), 0)
            
            for img_name in os.listdir(class_path):
                if img_name.lower().endswith(('.png', '.jpg', '.jpeg', '.avif', '.webp')):
                    img_path = os.path.join(class_path, img_name)
                    self.samples.append(img_path)
                    self.labels.append(class_idx)
    
    def _load_odir_mode(self):
        """Load from ODIR-5K dataset format"""
        json_path = os.path.join(self.data_dir, 'annotations', 'train.json')
        if os.path.exists(json_path):
            with open(json_path, 'r') as f:
                annotations = json.load(f)
            
            for ann in annotations:
                img_path = os.path.join(self.data_dir, 'images', ann['filename'])
                if os.path.exists(img_path):
                    # ODIR-5K uses 'left_eye_labels' and 'right_eye_labels'
                    # Each label is a list of conditions
                    labels = ann.get('left_eye_labels', []) + ann.get('right_eye_labels', [])
                    
                    # Map to binary or multi-class
                    if 'Normal' in labels or 'No DR' in labels:
                        class_idx = 0
                    elif 'Diabetic Retinopathy' in labels:
                        class_idx = 1
                    elif 'Glaucoma' in labels:
                        class_idx = 2
                    elif 'Cataract' in labels:
                        class_idx = 3
                    elif 'Age-related Macular Degeneration' in labels:
                        class_idx = 4
                    elif 'Hypertension' in labels:
                        class_idx = 5
                    elif 'Branch Retinal Vein Occlusion' in labels:
                        class_idx = 6
                    elif 'Retinitis Pigmentosa' in labels:
                        class_idx = 7
                    else:
                        continue
                    
                    self.samples.append(img_path)
                    self.labels.append(class_idx)
    
    def __len__(self):
        return len(self.samples)
    
    def __getitem__(self, idx):
        img_path = self.samples[idx]
        label = self.labels[idx]
        
        try:
            image = Image.open(img_path).convert('RGB')
        except Exception as e:
            print(f"Error loading image {img_path}: {e}")
            image = Image.new('RGB', (224, 224), (0, 0, 0))
        
        if self.transform:
            image = self.transform(image)
        
        return image, label


def train_eye_model(
    data_dir,
    epochs=10,
    batch_size=32,
    lr=0.001,
    model_name='mobilenet_v2',
    save_path='models/eye_disease_model.pth'
):
    """
    Train eye disease detection model
    
    Args:
        data_dir: Directory containing training data in folder mode
        epochs: Number of training epochs
        batch_size: Training batch size
        lr: Learning rate
        model_name: Base model to use (mobilenet_v2, efficientnet_b0, resnet50)
        save_path: Path to save trained model
    """
    device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
    print(f"Eye Disease Model Training - Using device: {device}")
    
    # Transforms
    data_transforms = {
        'train': transforms.Compose([
            transforms.Resize((224, 224)),
            transforms.RandomHorizontalFlip(),
            transforms.RandomRotation(15),
            transforms.ColorJitter(brightness=0.2, contrast=0.2, saturation=0.2),
            transforms.ToTensor(),
            transforms.Normalize([0.485, 0.456, 0.406], [0.229, 0.224, 0.225])
        ]),
        'val': transforms.Compose([
            transforms.Resize((224, 224)),
            transforms.ToTensor(),
            transforms.Normalize([0.485, 0.456, 0.406], [0.229, 0.224, 0.225])
        ]),
    }
    
    # Load dataset
    full_dataset = EyeDiseaseDataset(
        data_dir,
        transform=data_transforms['train'],
        mode='folder'
    )
    
    if len(full_dataset) == 0:
        print(f"No images found in {data_dir}")
        print("Please ensure your data directory has subfolders for each class:")
        print("  data_dir/")
        print("    ├── normal/")
        print("    │   ├── image1.jpg")
        print("    │   └── image2.jpg")
        print("    ├── cataract/")
        print("    │   └── image1.jpg")
        print("    └── ...")
        return
    
    print(f"Found {len(full_dataset)} images")
    print(f"Classes: {full_dataset.classes}")
    
    # Split dataset
    train_size = int(0.8 * len(full_dataset))
    val_size = len(full_dataset) - train_size
    train_dataset, val_dataset = random_split(full_dataset, [train_size, val_size])
    
    train_dataset.dataset.transform = data_transforms['train']
    val_dataset.dataset.transform = data_transforms['val']
    
    train_loader = DataLoader(train_dataset, batch_size=batch_size, shuffle=True, num_workers=4)
    val_loader = DataLoader(val_dataset, batch_size=batch_size, shuffle=False, num_workers=4)
    
    print(f"Training samples: {len(train_dataset)}, Validation samples: {len(val_dataset)}")
    
    # Initialize model
    model = get_eye_disease_model(num_classes=full_dataset.num_classes, model_name=model_name)
    model = model.to(device)
    
    criterion = nn.CrossEntropyLoss()
    optimizer = optim.Adam(model.parameters(), lr=lr)
    scheduler = optim.lr_scheduler.StepLR(optimizer, step_size=5, gamma=0.1)
    
    # Training loop
    best_acc = 0.0
    print("Starting Eye Disease Model training...")
    
    for epoch in range(epochs):
        model.train()
        running_loss = 0.0
        correct = 0
        total = 0
        
        for inputs, labels in train_loader:
            inputs, labels = inputs.to(device), labels.to(device)
            
            optimizer.zero_grad()
            outputs = model(inputs)
            loss = criterion(outputs, labels)
            loss.backward()
            optimizer.step()
            
            running_loss += loss.item() * inputs.size(0)
            _, predicted = outputs.max(1)
            total += labels.size(0)
            correct += predicted.eq(labels).sum().item()
        
        epoch_loss = running_loss / len(train_dataset)
        train_acc = 100.0 * correct / total
        
        # Validation
        model.eval()
        val_loss = 0.0
        val_correct = 0
        val_total = 0
        
        with torch.no_grad():
            for inputs, labels in val_loader:
                inputs, labels = inputs.to(device), labels.to(device)
                outputs = model(inputs)
                loss = criterion(outputs, labels)
                
                val_loss += loss.item() * inputs.size(0)
                _, predicted = outputs.max(1)
                val_total += labels.size(0)
                val_correct += predicted.eq(labels).sum().item()
        
        val_loss = val_loss / len(val_dataset)
        val_acc = 100.0 * val_correct / val_total
        
        print(f"Epoch {epoch+1}/{epochs} | "
              f"Loss: {epoch_loss:.4f} | Train Acc: {train_acc:.2f}% | "
              f"Val Loss: {val_loss:.4f} | Val Acc: {val_acc:.2f}%")
        
        # Save best model
        if val_acc > best_acc:
            best_acc = val_acc
            os.makedirs(os.path.dirname(save_path), exist_ok=True)
            torch.save({
                'epoch': epoch,
                'model_state_dict': model.state_dict(),
                'optimizer_state_dict': optimizer.state_dict(),
                'best_acc': best_acc,
                'classes': full_dataset.classes
            }, save_path)
            print(f"  -> New best model saved! (Acc: {best_acc:.2f}%)")
        
        scheduler.step()
    
    print(f"\nTraining complete! Best validation accuracy: {best_acc:.2f}%")
    print(f"Model saved to: {save_path}")
    
    return model, best_acc


def predict_eye_disease(model_path, image_path, device=None):
    """
    Make prediction on a single eye image
    
    Returns: (class_name, confidence, class_idx)
    """
    if device is None:
        device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
    
    # Load model
    checkpoint = torch.load(model_path, map_location=device)
    classes = checkpoint.get('classes', EyeDiseaseDataset.CLASS_MAPPING.keys())
    
    model = get_eye_disease_model(num_classes=len(classes))
    model.load_state_dict(checkpoint['model_state_dict'])
    model = model.to(device)
    model.eval()
    
    # Transform image
    transform = transforms.Compose([
        transforms.Resize((224, 224)),
        transforms.ToTensor(),
        transforms.Normalize([0.485, 0.456, 0.406], [0.229, 0.224, 0.225])
    ])
    
    image = Image.open(image_path).convert('RGB')
    image_tensor = transform(image).unsqueeze(0).to(device)
    
    # Predict
    with torch.no_grad():
        outputs = model(image_tensor)
        probabilities = torch.nn.functional.softmax(outputs, dim=1)
        confidence, predicted = probabilities.max(1)
    
    class_idx = predicted.item()
    class_name = classes[class_idx]
    confidence = confidence.item()
    
    return class_name, confidence, class_idx


if __name__ == "__main__":
    import sys
    
    # Default dataset path (modify this to your actual dataset location)
    # Recommended datasets:
    # 1. ODIR-5K (Kaggle): https://www.kaggle.com/andrewmvd/ocular-disease-recognition
    # 2. EyePACS (Kaggle): https://www.kaggle.com/c/diabetic-retinopathy-detection
    # 3. Messidor-2: https://www.adcis.net/en-gb/third-party/messidor/
    
    EYE_DATA_DIR = r"C:\Users\devil\Downloads\Datasets\EyeDisease\eye_disease_images"
    
    if len(sys.argv) > 1:
        EYE_DATA_DIR = sys.argv[1]
    
    if os.path.exists(EYE_DATA_DIR):
        print(f"Training eye disease model with data from: {EYE_DATA_DIR}")
        print("=" * 60)
        print("Expected folder structure:")
        print("  ├── normal/")
        print("  ├── cataract/")
        print("  ├── diabetic_retinopathy/")
        print("  ├── glaucoma/")
        print("  ├── macular_degeneration/")
        print("  └── (optional) other disease folders")
        print("=" * 60)
        
        train_eye_model(
            data_dir=EYE_DATA_DIR,
            epochs=10,
            batch_size=32,
            lr=0.001,
            model_name='mobilenet_v2',
            save_path='models/eye_disease_model.pth'
        )
    else:
        print(f"Data directory not found: {EYE_DATA_DIR}")
        print("\nTo train the eye disease model:")
        print("1. Download a dataset such as ODIR-5K from Kaggle")
        print("2. Organize images into folders by disease class")
        print("3. Run: python train_eye_disease.py <path_to_data_dir>")
        print("\nSupported datasets:")
        print("- ODIR-5K (recommended): Contains Normal, DR, Glaucoma, Cataract, AMD, etc.")
        print("- EyePACS: Diabetic Retinopathy detection")
        print("- Custom dataset with folder-per-class structure")