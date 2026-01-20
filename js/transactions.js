$(document).ready(function() {
    $('#depositForm').on('submit', function(e) {
        e.preventDefault();
        handleDeposit();
    });

    $('#amount').on('change', function() {
        const value = parseFloat($(this).val());
        if (!isNaN(value)) {
            $(this).val(Math.round(value));
        }
    });

    $('#transactionType').on('change', function() {
        const type = $(this).val();
        const submitBtn = $('#submitBtn');
        
        if (type === 'deposit') {
            submitBtn.text('Realizar Depósito');
            submitBtn.removeClass('btn-danger').addClass('btn-primary');
        } else {
            submitBtn.text('Realizar Retiro');
            submitBtn.removeClass('btn-primary').addClass('btn-danger');
        }
    });

    $('#sendMoneyForm').on('submit', function(e) {
        e.preventDefault();
        handleTransfer();
    });

    $('#transferAmount').on('change', function() {
        const value = parseFloat($(this).val());
        if (!isNaN(value)) {
            $(this).val(Math.round(value));
        }
    });

    if ($('#transactionsTableBody').length > 0) {
        loadTransactions();
        setupTransactionFilters();
    }

    updateDepositBalance();
});

function handleDeposit() {
    const amount = parseInt($('#amount').val());
    const type = $('#transactionType').val();
    const description = $('#description').val() || '';
    const currentBalance = getBalance();

    if (!amount || amount <= 0 || !Number.isInteger(amount)) {
        showErrorMessage('Por favor, ingresa un monto válido (número entero mayor a cero)', 'depositMessage');
        return;
    }

    if (type === 'withdrawal') {
        if (amount > currentBalance) {
            showErrorMessage('No tienes suficiente saldo para realizar este retiro', 'depositMessage');
            return;
        }
    }

    let newBalance;
    if (type === 'deposit') {
        newBalance = currentBalance + amount;
    } else {
        newBalance = currentBalance - amount;
    }

    setBalance(newBalance);

    const transaction = {
        type: type,
        amount: type === 'deposit' ? amount : -amount,
        description: description || (type === 'deposit' ? 'Depósito realizado' : 'Retiro realizado'),
        date: new Date().toISOString()
    };

    addTransaction(transaction);

    const message = type === 'deposit' 
        ? `Depósito de CLP$${formatCurrency(amount)} realizado exitosamente` 
        : `Retiro de CLP$${formatCurrency(amount)} realizado exitosamente`;
    
    showSuccessMessage(message, 'depositMessage');

    setTimeout(() => {
        $('#depositForm')[0].reset();
        $('#depositMessage').addClass('d-none');
        updateDepositBalance();
    }, 3000);

    animateBalanceUpdate($('#currentBalance'));
}

function handleTransfer() {
    const contactId = $('#contactId').val();
    const amount = parseInt($('#transferAmount').val());
    const description = $('#transferDescription').val() || '';
    const currentBalance = getBalance();

    if (!contactId) {
        showErrorMessage('Por favor, selecciona un contacto', 'transferMessage');
        return;
    }

    if (!amount || amount <= 0) {
        showErrorMessage('Por favor, ingresa un monto válido mayor a cero', 'transferMessage');
        return;
    }

    if (amount > currentBalance) {
        showErrorMessage('No tienes suficiente saldo para realizar esta transferencia', 'transferMessage');
        return;
    }

    const contacts = getContacts();
    const contact = contacts.find(c => c.id === contactId);
    
    if (!contact) {
        showErrorMessage('Contacto no encontrado', 'transferMessage');
        return;
    }

    const newBalance = currentBalance - amount;
    setBalance(newBalance);

    const transaction = {
        type: 'transfer',
        amount: -amount,
        description: description || `Transferencia a ${contact.name}`,
        contactId: contactId,
        contactName: contact.name,
        date: new Date().toISOString()
    };

    addTransaction(transaction);

    simulateReceivedTransaction(contact, amount, description);

    const message = `Transferencia de CLP$${formatCurrency(amount)} a ${contact.name} realizada exitosamente`;
    showSuccessMessage(message, 'transferMessage');

    setTimeout(() => {
        $('#sendMoneyForm')[0].reset();
        $('#selectedContact').val('');
        $('#contactId').val('');
        $('#transferMessage').addClass('d-none');
        
        const balanceElements = $('#availableBalance, [id*="balance"]');
        balanceElements.each(function() {
            animateBalanceUpdate($(this));
        });
    }, 3000);
}

function simulateReceivedTransaction(contact, amount, description) {
    console.log(`Simulación: ${contact.name} recibió CLP$${formatCurrency(amount)}`);
}

function updateDepositBalance() {
    const balance = getBalance();
    $('#currentBalance').text('CLP$' + formatCurrency(balance));
}

function loadTransactions() {
    const transactions = getTransactions();
    const tableBody = $('#transactionsTableBody');
    
    const sortedTransactions = transactions.sort((a, b) => 
        new Date(b.date) - new Date(a.date)
    );

    if (sortedTransactions.length === 0) {
        tableBody.html(`
            <tr>
                <td colspan="6" class="text-center py-5 text-muted">
                    No hay transacciones registradas
                </td>
            </tr>
        `);
        return;
    }

    let tableRows = '';
    sortedTransactions.forEach(transaction => {
        const date = formatDate(transaction.date);
        const type = getTransactionTypeText(transaction.type);
        const amount = parseInt(transaction.amount);
        const isPositive = amount >= 0;
        const amountClass = isPositive ? 'text-success' : 'text-danger';
        const amountSign = isPositive ? '+' : '';
        
        const balanceAfter = Math.round(calculateBalanceAfter(transaction, sortedTransactions));

        let badge = '';
        let badgeClass = '';
        switch(transaction.type) {
            case 'deposit':
                badgeClass = 'badge-deposit';
                break;
            case 'withdrawal':
                badgeClass = 'badge-withdrawal';
                break;
            case 'transfer':
                badgeClass = 'badge-transfer';
                break;
            case 'received':
                badgeClass = 'badge-received';
                break;
        }
        badge = `<span class="${badgeClass}">${type}</span>`;

        const contactName = transaction.contactName || '-';

        tableRows += `
            <tr class="fade-in">
                <td>${date}</td>
                <td>${badge}</td>
                <td>${transaction.description || '-'}</td>
                <td>${contactName}</td>
                <td class="text-end ${amountClass} fw-bold">${amountSign}CLP$${formatCurrency(Math.abs(amount))}</td>
                <td class="text-end">CLP$${formatCurrency(balanceAfter)}</td>
            </tr>
        `;
    });

    tableBody.html(tableRows);

    $('#totalTransactions').text(sortedTransactions.length);
    
    const currentBalance = getBalance();
    $('#currentBalance').text('CLP$' + formatCurrency(currentBalance));
}

function calculateBalanceAfter(transaction, allTransactions) {
    const index = allTransactions.indexOf(transaction);
    let balance = 0;
    
    for (let i = allTransactions.length - 1; i >= index; i--) {
        balance += parseInt(allTransactions[i].amount);
    }
    
    return Math.round(balance);
}

function setupTransactionFilters() {
    $('#filterType').on('change', function() {
        filterTransactions();
    });

    $('#searchTransaction').on('input', function() {
        filterTransactions();
    });
}

function filterTransactions() {
    const filterType = $('#filterType').val();
    const searchText = $('#searchTransaction').val().toLowerCase();
    const allTransactions = getTransactions().sort((a, b) => 
        new Date(b.date) - new Date(a.date)
    );

    let filteredTransactions = allTransactions;

    if (filterType !== 'all') {
        filteredTransactions = filteredTransactions.filter(t => t.type === filterType);
    }

    if (searchText) {
        filteredTransactions = filteredTransactions.filter(t => {
            const description = (t.description || '').toLowerCase();
            const contactName = (t.contactName || '').toLowerCase();
            return description.includes(searchText) || contactName.includes(searchText);
        });
    }

    const tableBody = $('#transactionsTableBody');
    
    if (filteredTransactions.length === 0) {
        tableBody.html(`
            <tr>
                <td colspan="6" class="text-center py-5 text-muted">
                    No se encontraron transacciones que coincidan con los filtros
                </td>
            </tr>
        `);
        return;
    }

    let tableRows = '';
    filteredTransactions.forEach(transaction => {
        const date = formatDate(transaction.date);
        const type = getTransactionTypeText(transaction.type);
        const amount = parseInt(transaction.amount);
        const isPositive = amount >= 0;
        const amountClass = isPositive ? 'text-success' : 'text-danger';
        const amountSign = isPositive ? '+' : '';
        const balanceAfter = calculateBalanceAfter(transaction, getTransactions().sort((a, b) => 
            new Date(b.date) - new Date(a.date)
        ));

        let badge = '';
        let badgeClass = '';
        switch(transaction.type) {
            case 'deposit':
                badgeClass = 'badge-deposit';
                break;
            case 'withdrawal':
                badgeClass = 'badge-withdrawal';
                break;
            case 'transfer':
                badgeClass = 'badge-transfer';
                break;
            case 'received':
                badgeClass = 'badge-received';
                break;
        }
        badge = `<span class="${badgeClass}">${type}</span>`;

        const contactName = transaction.contactName || '-';

        tableRows += `
            <tr class="fade-in">
                <td>${date}</td>
                <td>${badge}</td>
                <td>${transaction.description || '-'}</td>
                <td>${contactName}</td>
                <td class="text-end ${amountClass} fw-bold">${amountSign}CLP$${formatCurrency(Math.abs(amount))}</td>
                <td class="text-end">CLP$${formatCurrency(balanceAfter)}</td>
            </tr>
        `;
    });

    tableBody.html(tableRows);
}

function animateBalanceUpdate(element) {
    element.css('transform', 'scale(1.1)');
    setTimeout(() => {
        element.css('transition', 'transform 0.3s ease');
        element.css('transform', 'scale(1)');
    }, 300);
}
