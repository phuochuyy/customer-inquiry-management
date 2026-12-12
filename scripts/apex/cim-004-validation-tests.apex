// CIM-004: runs the Inquiry__c validation rule test cases TC-004-01..06.
// Every insert is rolled back, so the script leaves no data behind.
// Requires the sample data (data/sample) to be imported.
// Usage: sf apex run --file scripts/apex/cim-004-validation-tests.apex

Account tokyo = [SELECT Id FROM Account WHERE Name = 'Tokyo IT Solutions' LIMIT 1];
Account osaka = [SELECT Id FROM Account WHERE Name = 'Osaka Trading' LIMIT 1];
Contact tanaka = [SELECT Id FROM Contact WHERE LastName = 'Tanaka' AND AccountId = :tokyo.Id LIMIT 1];
Contact suzuki = [SELECT Id FROM Contact WHERE LastName = 'Suzuki' AND AccountId = :osaka.Id LIMIT 1];

Map<String, Inquiry__c> cases = new Map<String, Inquiry__c>{
    'TC-004-01 valid inquiry with matching contact' => new Inquiry__c(
        Subject__c = 'TC-004-01', Account__c = tokyo.Id, Contact__c = tanaka.Id,
        Description__c = 'Valid description.'),
    'TC-004-02 blank description' => new Inquiry__c(
        Subject__c = 'TC-004-02', Account__c = tokyo.Id, Contact__c = tanaka.Id,
        Description__c = null),
    'TC-004-03 contact from another account' => new Inquiry__c(
        Subject__c = 'TC-004-03', Account__c = tokyo.Id, Contact__c = suzuki.Id,
        Description__c = 'Valid description.'),
    'TC-004-04 valid inquiry without contact' => new Inquiry__c(
        Subject__c = 'TC-004-04', Account__c = tokyo.Id, Contact__c = null,
        Description__c = 'Valid description.'),
    'TC-004-05 whitespace-only description' => new Inquiry__c(
        Subject__c = 'TC-004-05', Account__c = tokyo.Id, Contact__c = tanaka.Id,
        Description__c = '   '),
    'TC-004-06 blank description and mismatched contact' => new Inquiry__c(
        Subject__c = 'TC-004-06', Account__c = tokyo.Id, Contact__c = suzuki.Id,
        Description__c = null)
};

for (String name : cases.keySet()) {
    Savepoint sp = Database.setSavepoint();
    Database.SaveResult result = Database.insert(cases.get(name), false);
    List<String> errors = new List<String>();
    for (Database.Error err : result.getErrors()) {
        errors.add(err.getFields() + ' ' + err.getMessage());
    }
    System.debug(LoggingLevel.ERROR, 'RESULT ' + name + ' => '
        + (result.isSuccess() ? 'CREATED' : 'REJECTED ' + String.join(errors, ' | ')));
    Database.rollback(sp);
}
